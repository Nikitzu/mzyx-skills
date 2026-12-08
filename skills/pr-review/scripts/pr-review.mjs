#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const CONFIG_PATH = join(homedir(), '.config', 'pr-review', 'config.json');

export const DEFAULT_CONFIG = Object.freeze({
  orgs: [],
  include: ['review-requested', 'assigned'],
  skip: { drafts: true, approvedByMe: true, myOpenThreads: true, authors: ['dependabot', 'renovate'], repos: [], labels: [], staleDays: null },
  autoApprove: true,
  rulesFile: null,
  schedule: ['0 9,13 * * 1-5', '20 16 * * 1-5'],
});

export class ConfigError extends Error {
  constructor(field, problem) {
    super(`${field}: ${problem}`);
    this.field = field;
  }
}

const isStringList = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');
const INCLUDE_VALUES = ['review-requested', 'assigned'];

export function parseConfig(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ConfigError('config', 'not valid JSON');
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new ConfigError('config', 'must be a JSON object');
  const config = { ...DEFAULT_CONFIG, ...raw, skip: { ...DEFAULT_CONFIG.skip, ...(raw.skip ?? {}) } };
  const { skip } = config;

  if (!isStringList(config.orgs) || config.orgs.length === 0) throw new ConfigError('orgs', 'list at least one GitHub organisation');
  if (!isStringList(config.include) || config.include.length === 0 || config.include.some((value) => !INCLUDE_VALUES.includes(value)))
    throw new ConfigError('include', `use one or both of ${INCLUDE_VALUES.join(', ')}`);
  for (const flag of ['drafts', 'approvedByMe', 'myOpenThreads']) {
    if (typeof skip[flag] !== 'boolean') throw new ConfigError(`skip.${flag}`, 'must be true or false');
  }
  for (const list of ['authors', 'repos', 'labels']) {
    if (!isStringList(skip[list])) throw new ConfigError(`skip.${list}`, 'must be a list of strings');
  }
  if (skip.staleDays !== null && !(Number.isInteger(skip.staleDays) && skip.staleDays > 0))
    throw new ConfigError('skip.staleDays', 'must be null or a whole number of days above 0');
  if (typeof config.autoApprove !== 'boolean') throw new ConfigError('autoApprove', 'must be true or false');
  if (config.rulesFile !== null && typeof config.rulesFile !== 'string') throw new ConfigError('rulesFile', 'must be null or a file path');
  const schedule = typeof config.schedule === 'string' ? [config.schedule] : config.schedule;
  const isCron = (entry) => typeof entry === 'string' && entry.trim().split(/\s+/).length === 5;
  if (!Array.isArray(schedule) || schedule.length === 0 || !schedule.every(isCron))
    throw new ConfigError('schedule', 'must be a 5-field cron expression or a list of them');
  return { ...config, schedule };
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function mergeSearches(...lists) {
  const byUrl = new Map();
  for (const item of lists.flat()) {
    if (byUrl.has(item.url)) continue;
    byUrl.set(item.url, {
      url: item.url,
      repo: item.repository.nameWithOwner,
      number: item.number,
      author: item.author?.login ?? '',
      isDraft: Boolean(item.isDraft),
      labels: (item.labels ?? []).map((label) => label.name),
      updatedAt: item.updatedAt,
    });
  }
  return [...byUrl.values()];
}

export function skipReason(pr, config, now) {
  const { skip } = config;
  if (skip.drafts && pr.isDraft) return 'draft';
  if (skip.authors.some((name) => pr.author.includes(name))) return 'author';
  if (skip.repos.some((repo) => repo === pr.repo || repo === pr.repo.split('/')[1])) return 'repo';
  if (pr.labels.some((label) => skip.labels.includes(label))) return 'label';
  if (skip.staleDays !== null && now - new Date(pr.updatedAt) > skip.staleDays * DAY_MS) return 'stale';
  return null;
}

export function reviewSkipReason(state, config, me) {
  if (config.skip.approvedByMe && state.reviews.nodes.some((review) => review.author?.login === me && review.state === 'APPROVED')) return 'approved';
  const mine = state.reviewThreads.nodes.filter((thread) => !thread.isResolved && thread.comments.nodes.some((comment) => comment.author?.login === me));
  if (config.skip.myOpenThreads && mine.length > 0 && mine.every((thread) => thread.comments.nodes.at(-1)?.author?.login === me)) return 'open-thread';
  return null;
}

export function pendingLine(pr, readState, config, me) {
  try {
    const state = readState(pr);
    return reviewSkipReason(state, config, me) === null ? `${pr.url} ${state.headRefOid}` : null;
  } catch (error) {
    return `${pr.url} error: ${String(error.stderr || error.message).trim().split('\n')[0]}`;
  }
}

export function overlappingPrs(target, others) {
  const targetPaths = new Set(target.files.map((file) => file.path));
  return others
    .filter((pr) => pr.number !== target.number)
    .map((pr) => ({ number: pr.number, title: pr.title, author: pr.author?.login ?? '', shared: pr.files.map((file) => file.path).filter((path) => targetPaths.has(path)) }))
    .filter((pr) => pr.shared.length > 0);
}

export const GH_TIMEOUT_MS = 60000;

export function ghErrorMessage(error, args) {
  const command = `gh ${args.join(' ')}`;
  if (error.code === 'ETIMEDOUT') return `${command} timed out after ${GH_TIMEOUT_MS / 1000}s`;
  return `${command} failed: ${String(error.stderr || error.message).trim().split('\n')[0]}`;
}

export const SKIPPED_PATH = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|bun\.lockb?|docs\.lock\.json)$|(^|\/)(generated|__snapshots__|dist)\/|\.snap$|\.contract\.json$|\.min\.(js|css)$/;

export function diffFromFiles(files) {
  return files
    .map((file) => [`diff --git a/${file.previous_filename ?? file.filename} b/${file.filename}`, ...(file.patch ? [file.patch] : [])].join('\n'))
    .join('\n');
}

export const isTooManyFiles = (error) => /exceeded the maximum number of files/i.test(String(error?.message));

export function filterDiff(raw, onlyRegex) {
  const only = onlyRegex ? new RegExp(onlyRegex) : null;
  const out = [];
  let keep = false;
  let inHunk = false;
  let oldLine = 0;
  let newLine = 0;
  for (const line of raw.split('\n')) {
    if (line.startsWith('diff --git ')) {
      const path = line.slice(line.lastIndexOf(' b/') + 3);
      keep = !SKIPPED_PATH.test(path) && (!only || only.test(path));
      inHunk = false;
      if (keep) out.push(`## ${path}`);
      continue;
    }
    if (!keep) continue;
    const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      inHunk = true;
      out.push(line);
      continue;
    }
    if (!inHunk || line === '' || line.startsWith('\\')) continue;
    if (line.startsWith('+')) out.push(`+${newLine++} ${line.slice(1)}`);
    else if (line.startsWith('-')) out.push(`-${oldLine++} ${line.slice(1)}`);
    else {
      out.push(line);
      oldLine++;
      newLine++;
    }
  }
  return out.join('\n');
}

export function fileStats(raw) {
  const stats = [];
  for (const line of filterDiff(raw).split('\n')) {
    if (line.startsWith('## ')) stats.push({ path: line.slice(3), adds: 0, dels: 0 });
    else if (/^\+\d/.test(line)) stats.at(-1).adds++;
    else if (/^-\d/.test(line)) stats.at(-1).dels++;
  }
  return stats.map(({ path, adds, dels }) => `+${adds} -${dels} ${path}`).join('\n');
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function gh(args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], timeout: GH_TIMEOUT_MS });
  } catch (error) {
    throw new Error(ghErrorMessage(error, args));
  }
}

const SEARCH_FLAG = { 'review-requested': '--review-requested=@me', assigned: '--assignee=@me' };
const SEARCH_FIELDS = 'repository,number,author,isDraft,labels,updatedAt,url';

function searchPrs(config) {
  const lists = [];
  for (const org of config.orgs) {
    for (const include of config.include) {
      lists.push(JSON.parse(gh(['search', 'prs', SEARCH_FLAG[include], '--owner', org, '--state', 'open', '--limit', '100', '--json', SEARCH_FIELDS])));
    }
  }
  return mergeSearches(...lists).filter((pr) => skipReason(pr, config, new Date()) === null);
}

const REVIEW_STATE_QUERY = `query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) { pullRequest(number: $number) {
    headRefOid
    reviewThreads(first: 100) { nodes { isResolved comments(first: 100) { nodes { author { login } } } } }
    reviews(last: 100) { nodes { author { login } state } }
  } }
}`;

function reviewState(pr) {
  const [owner, name] = pr.repo.split('/');
  const response = JSON.parse(gh(['api', 'graphql', '-f', `query=${REVIEW_STATE_QUERY}`, '-F', `owner=${owner}`, '-F', `name=${name}`, '-F', `number=${pr.number}`]));
  return response.data.repository.pullRequest;
}

function pending() {
  const config = loadConfig();
  const me = gh(['api', 'user', '--jq', '.login']).trim();
  for (const pr of searchPrs(config)) {
    const line = pendingLine(pr, reviewState, config, me);
    if (line) console.log(line);
  }
}

function overlaps([repo, number]) {
  if (!repo || !number) fail(USAGE);
  const open = JSON.parse(gh(['pr', 'list', '-R', repo, '--state', 'open', '--limit', '100', '--json', 'number,title,author,files']));
  const target = open.find((pr) => pr.number === Number(number)) ?? JSON.parse(gh(['pr', 'view', String(number), '-R', repo, '--json', 'number,title,author,files']));
  for (const pr of overlappingPrs(target, open)) console.log(`#${pr.number} ${pr.title} (${pr.author}): ${pr.shared.join(', ')}`);
}

function prDiff(repo, number) {
  if (!repo || !number) fail(USAGE);
  try {
    return gh(['pr', 'diff', String(number), '-R', repo]);
  } catch (error) {
    if (!isTooManyFiles(error)) throw error;
    const lines = gh(['api', `repos/${repo}/pulls/${number}/files`, '--paginate', '--jq', '.[] | {filename, previous_filename, patch}']);
    return diffFromFiles(lines.split('\n').filter(Boolean).map((line) => JSON.parse(line)));
  }
}

function checkGh() {
  try {
    execFileSync('gh', ['--version'], { stdio: 'ignore', timeout: GH_TIMEOUT_MS });
  } catch {
    fail('Install the GitHub CLI: https://cli.github.com');
  }
  try {
    execFileSync('gh', ['auth', 'status'], { stdio: 'ignore', timeout: GH_TIMEOUT_MS });
  } catch {
    fail('Run: gh auth login');
  }
}

function loadConfig() {
  let text;
  try {
    text = readFileSync(CONFIG_PATH, 'utf8');
  } catch {
    fail(`No config at ${CONFIG_PATH}: run the pr-review setup`);
  }
  try {
    return parseConfig(text);
  } catch (error) {
    fail(`Config error in ${CONFIG_PATH}: ${error.message}`);
  }
}

const USAGE = `Usage: pr-review.mjs <command>
  config                               print the checked config
  pending                              PRs to review: "<url> <headSha>", or "<url> error: <message>"
  files <owner/repo> <number>          kept files: "+adds -dels path"
  diff <owner/repo> <number> [regex]   filtered diff, "+N" added and "-N" deleted lines
  overlaps <owner/repo> <number>       other open PRs changing the same files`;

function main([command, ...args]) {
  const commands = {
    config: () => console.log(JSON.stringify(loadConfig(), null, 2)),
    pending,
    overlaps,
    diff: ([repo, number, only]) => console.log(filterDiff(prDiff(repo, number), only)),
    files: ([repo, number]) => console.log(fileStats(prDiff(repo, number))),
  };
  if (!commands[command]) fail(USAGE);
  checkGh();
  try {
    commands[command](args);
  } catch (error) {
    fail(error.message);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
