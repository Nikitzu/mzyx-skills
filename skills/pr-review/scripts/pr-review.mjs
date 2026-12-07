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
  schedule: '0 9,11,13,15,17 * * 1-5',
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
  if (typeof config.schedule !== 'string' || config.schedule.trim().split(/\s+/).length !== 5)
    throw new ConfigError('schedule', 'must be a 5-field cron expression');
  return config;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

function checkGh() {
  try {
    execFileSync('gh', ['--version'], { stdio: 'ignore' });
  } catch {
    fail('Install the GitHub CLI: https://cli.github.com');
  }
  try {
    execFileSync('gh', ['auth', 'status'], { stdio: 'ignore' });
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
  diff <owner/repo> <number> [regex]   filtered diff, "+N" added and "-N" deleted lines`;

function main([command, ...args]) {
  const commands = {
    config: () => console.log(JSON.stringify(loadConfig(), null, 2)),
  };
  if (!commands[command]) fail(USAGE);
  checkGh();
  commands[command](args);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
