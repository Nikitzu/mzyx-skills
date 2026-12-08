import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfig, ConfigError, DEFAULT_CONFIG, filterDiff, fileStats, mergeSearches, skipReason, reviewSkipReason, overlappingPrs, pendingLine, ghErrorMessage, diffFromFiles, isTooManyFiles } from './pr-review.mjs';

const fieldOf = (text) => {
  try { parseConfig(text); } catch (error) { assert.ok(error instanceof ConfigError); return error.field; }
  assert.fail('expected a ConfigError');
};

test('fills every default under a minimal config', () => {
  const config = parseConfig('{"orgs":["acme"]}');
  assert.deepEqual(config.orgs, ['acme']);
  assert.deepEqual(config.include, DEFAULT_CONFIG.include);
  assert.equal(config.skip.drafts, true);
  assert.deepEqual(config.skip.authors, ['dependabot', 'renovate']);
  assert.equal(config.skip.staleDays, null);
  assert.equal(config.autoApprove, true);
  assert.equal(config.schedule, DEFAULT_CONFIG.schedule);
});

test('keeps the other skip defaults when the user sets one', () => {
  const config = parseConfig('{"orgs":["acme"],"skip":{"labels":["wip"]}}');
  assert.deepEqual(config.skip.labels, ['wip']);
  assert.equal(config.skip.myOpenThreads, true);
});

test('names the field that is wrong', () => {
  assert.equal(fieldOf('{}'), 'orgs');
  assert.equal(fieldOf('{"orgs":[]}'), 'orgs');
  assert.equal(fieldOf('{"orgs":["acme"],"include":["all"]}'), 'include');
  assert.equal(fieldOf('{"orgs":["acme"],"skip":{"staleDays":"7"}}'), 'skip.staleDays');
  assert.equal(fieldOf('{"orgs":["acme"],"skip":{"authors":"bot"}}'), 'skip.authors');
  assert.equal(fieldOf('{"orgs":["acme"],"autoApprove":"yes"}'), 'autoApprove');
  assert.equal(fieldOf('{"orgs":["acme"],"rulesFile":3}'), 'rulesFile');
  assert.equal(fieldOf('not json'), 'config');
});

test('starts each error message with the field', () => {
  assert.throws(() => parseConfig('{"orgs":["acme"],"skip":{"staleDays":-1}}'), { message: /^skip\.staleDays: / });
});

const DIFF = [
  'diff --git a/src/app.ts b/src/app.ts',
  'index 111..222 100644',
  '--- a/src/app.ts',
  '+++ b/src/app.ts',
  '@@ -10,4 +10,5 @@ export function app() {',
  ' const a = 1;',
  '-const b = 2;',
  '+const b = 3;',
  '+const c = 4;',
  ' return a;',
  '@@ -40,2 +41,2 @@',
  ' end();',
  '-old();',
  '+fresh();',
  'diff --git a/pnpm-lock.yaml b/pnpm-lock.yaml',
  '--- a/pnpm-lock.yaml',
  '+++ b/pnpm-lock.yaml',
  '@@ -1,1 +1,1 @@',
  '-lockfileVersion: 8',
  '+lockfileVersion: 9',
  'diff --git a/src/gone.ts b/src/gone.ts',
  'deleted file mode 100644',
  '--- a/src/gone.ts',
  '+++ /dev/null',
  '@@ -1,2 +0,0 @@',
  '-first();',
  '-second();',
  'diff --git a/api/generated/types.ts b/api/generated/types.ts',
  '--- a/api/generated/types.ts',
  '+++ b/api/generated/types.ts',
  '@@ -1 +1 @@',
  '-x',
  '+y',
].join('\n');

test('numbers added lines with the new line and deleted lines with the old one', () => {
  const lines = filterDiff(DIFF).split('\n');
  assert.ok(lines.includes('## src/app.ts'));
  assert.ok(lines.includes('-11 const b = 2;'));
  assert.ok(lines.includes('+11 const b = 3;'));
  assert.ok(lines.includes('+12 const c = 4;'));
  assert.ok(lines.includes(' return a;'));
  assert.ok(lines.includes('-41 old();'));
  assert.ok(lines.includes('+42 fresh();'));
});

test('numbers a deletion-only file on the left side', () => {
  const lines = filterDiff(DIFF).split('\n');
  assert.ok(lines.includes('## src/gone.ts'));
  assert.ok(lines.includes('-1 first();'));
  assert.ok(lines.includes('-2 second();'));
});

test('drops lockfiles and generated files', () => {
  const text = filterDiff(DIFF);
  assert.ok(!text.includes('pnpm-lock.yaml'));
  assert.ok(!text.includes('generated/types.ts'));
});

test('keeps only paths matching the regex when one is given', () => {
  const text = filterDiff(DIFF, 'gone');
  assert.ok(text.includes('## src/gone.ts'));
  assert.ok(!text.includes('## src/app.ts'));
});

test('counts kept lines per file', () => {
  assert.deepEqual(fileStats(DIFF).split('\n'), ['+3 -2 src/app.ts', '+0 -2 src/gone.ts']);
});

test('drops every skipped kind of path', () => {
  for (const path of ['package-lock.json', 'yarn.lock', 'bun.lockb', 'a/__snapshots__/x.snap', 'b.snap', 'x/docs.lock.json', 'c/use.contract.json', 'd/app.min.js', 'dist/index.js']) {
    assert.equal(filterDiff(`diff --git a/${path} b/${path}\n@@ -1 +1 @@\n-a\n+b`), '', path);
  }
});

const item = (over = {}) => ({
  url: 'https://github.com/acme/web/pull/1', number: 1, repository: { nameWithOwner: 'acme/web' },
  author: { login: 'ada' }, isDraft: false, labels: [], updatedAt: '2026-12-01T10:00:00Z', ...over,
});
const cfg = (skip = {}) => parseConfig(JSON.stringify({ orgs: ['acme'], skip }));
const NOW = new Date('2026-12-07T10:00:00Z');

test('lists a PR found by both searches once', () => {
  const second = item({ url: 'https://github.com/acme/web/pull/2', number: 2 });
  const prs = mergeSearches([item(), second], [item()]);
  assert.deepEqual(prs.map((pr) => pr.number), [1, 2]);
  assert.equal(prs[0].repo, 'acme/web');
  assert.equal(prs[0].author, 'ada');
});

test('skips drafts only while the option is on', () => {
  const [pr] = mergeSearches([item({ isDraft: true })]);
  assert.equal(skipReason(pr, cfg(), NOW), 'draft');
  assert.equal(skipReason(pr, cfg({ drafts: false }), NOW), null);
});

test('skips authors whose login contains a listed name', () => {
  const [bot] = mergeSearches([item({ author: { login: 'dependabot[bot]' } })]);
  const [app] = mergeSearches([item({ author: { login: 'app/renovate' } })]);
  assert.equal(skipReason(bot, cfg(), NOW), 'author');
  assert.equal(skipReason(app, cfg(), NOW), 'author');
  assert.equal(skipReason(bot, cfg({ authors: [] }), NOW), null);
});

test('skips listed repos and labels', () => {
  const [pr] = mergeSearches([item({ labels: [{ name: 'wip' }] })]);
  assert.equal(skipReason(pr, cfg({ repos: ['acme/web'] }), NOW), 'repo');
  assert.equal(skipReason(pr, cfg({ repos: ['web'] }), NOW), 'repo');
  assert.equal(skipReason(pr, cfg({ labels: ['wip'] }), NOW), 'label');
  assert.equal(skipReason(pr, cfg({ labels: ['other'] }), NOW), null);
});

test('skips PRs not updated in staleDays, never when staleDays is null', () => {
  const [pr] = mergeSearches([item({ updatedAt: '2026-11-20T10:00:00Z' })]);
  assert.equal(skipReason(pr, cfg({ staleDays: 14 }), NOW), 'stale');
  assert.equal(skipReason(pr, cfg({ staleDays: 30 }), NOW), null);
  assert.equal(skipReason(pr, cfg(), NOW), null);
});

const state = (over = {}) => ({
  headRefOid: 'abc123',
  reviewThreads: { nodes: [] },
  reviews: { nodes: [] },
  ...over,
});
const thread = (isResolved, ...logins) => ({ isResolved, comments: { nodes: logins.map((login) => ({ author: { login } })) } });
const review = (login, state) => ({ author: { login }, state });

test('skips a PR the user approved, at any commit', () => {
  const approved = state({ reviews: { nodes: [review('me', 'COMMENTED'), review('me', 'APPROVED')] } });
  assert.equal(reviewSkipReason(approved, cfg(), 'me'), 'approved');
  assert.equal(reviewSkipReason(approved, cfg({ approvedByMe: false }), 'me'), null);
});

test('reviews again once the approval is dismissed or came from someone else', () => {
  assert.equal(reviewSkipReason(state({ reviews: { nodes: [review('me', 'DISMISSED')] } }), cfg(), 'me'), null);
  assert.equal(reviewSkipReason(state({ reviews: { nodes: [review('bob', 'APPROVED')] } }), cfg(), 'me'), null);
});

test('skips a PR with an unresolved thread the user commented in', () => {
  const open = state({ reviewThreads: { nodes: [thread(false, 'bob', 'me')] } });
  assert.equal(reviewSkipReason(open, cfg(), 'me'), 'open-thread');
  assert.equal(reviewSkipReason(open, cfg({ myOpenThreads: false }), 'me'), null);
});

test('ignores resolved threads and threads without the user', () => {
  assert.equal(reviewSkipReason(state({ reviewThreads: { nodes: [thread(true, 'me')] } }), cfg(), 'me'), null);
  assert.equal(reviewSkipReason(state({ reviewThreads: { nodes: [thread(false, 'bob')] } }), cfg(), 'me'), null);
});

test('lists other open PRs that touch the same files, with the shared paths', () => {
  const pr = (number, ...paths) => ({ number, title: `pr ${number}`, author: { login: 'ada' }, files: paths.map((path) => ({ path })) });
  const target = pr(406, 'src/select/Select.tsx', 'src/select/useSelect.ts');
  const found = overlappingPrs(target, [target, pr(403, 'src/select/Select.tsx', 'src/select/useSelect.ts', 'README.md'), pr(410, 'src/button/Button.tsx')]);
  assert.deepEqual(found, [{ number: 403, title: 'pr 403', author: 'ada', shared: ['src/select/Select.tsx', 'src/select/useSelect.ts'] }]);
});

test('reports a PR whose review state cannot be read and keeps going', () => {
  const pr = (number) => ({ url: `https://github.com/acme/web/pull/${number}`, repo: 'acme/web', number });
  const readState = (p) => {
    if (p.number === 2) throw Object.assign(new Error('gh failed'), { stderr: 'HTTP 404: Not Found\nmore' });
    return { headRefOid: `sha${p.number}`, reviewThreads: { nodes: [] }, reviews: { nodes: [] } };
  };
  const lines = [1, 2, 3].map((n) => pendingLine(pr(n), readState, cfg(), 'me'));
  assert.deepEqual(lines, ['https://github.com/acme/web/pull/1 sha1', 'https://github.com/acme/web/pull/2 error: HTTP 404: Not Found', 'https://github.com/acme/web/pull/3 sha3']);
});

test('returns null for a PR skipped by review state', () => {
  const readState = () => ({ headRefOid: 'x', reviewThreads: { nodes: [] }, reviews: { nodes: [{ author: { login: 'me' }, state: 'APPROVED' }] } });
  assert.equal(pendingLine({ url: 'u', repo: 'acme/web', number: 1 }, readState, cfg(), 'me'), null);
});

test('names the gh call that timed out', () => {
  const error = Object.assign(new Error('spawnSync gh ETIMEDOUT'), { code: 'ETIMEDOUT' });
  assert.equal(ghErrorMessage(error, ['search', 'prs', '--owner', 'acme']), 'gh search prs --owner acme timed out after 60s');
});

test('keeps the first line of other gh errors', () => {
  const error = Object.assign(new Error('Command failed'), { stderr: 'HTTP 502: Bad Gateway\nmore' });
  assert.equal(ghErrorMessage(error, ['api', 'user']), 'gh api user failed: HTTP 502: Bad Gateway');
});

test('defaults to three weekday runs: 9:00, 13:00 and 16:20', () => {
  assert.deepEqual(parseConfig('{"orgs":["acme"]}').schedule, ['0 9,13 * * 1-5', '20 16 * * 1-5']);
});

test('accepts one schedule as a string or several as a list', () => {
  assert.deepEqual(parseConfig('{"orgs":["acme"],"schedule":"0 9 * * 1-5"}').schedule, ['0 9 * * 1-5']);
  assert.deepEqual(parseConfig('{"orgs":["acme"],"schedule":["0 9 * * *","30 17 * * *"]}').schedule, ['0 9 * * *', '30 17 * * *']);
});

test('names schedule when a list entry is not a cron expression', () => {
  assert.equal(fieldOf('{"orgs":["acme"],"schedule":["0 9 * * *","soon"]}'), 'schedule');
  assert.equal(fieldOf('{"orgs":["acme"],"schedule":[]}'), 'schedule');
});

test('reviews again once someone answers the user in an open thread', () => {
  const answered = state({ reviewThreads: { nodes: [thread(false, 'me', 'bob')] } });
  assert.equal(reviewSkipReason(answered, cfg(), 'me'), null);
});

test('reviews again when any of the user open threads has a reply', () => {
  const mixed = state({ reviewThreads: { nodes: [thread(false, 'me'), thread(false, 'me', 'bob')] } });
  assert.equal(reviewSkipReason(mixed, cfg(), 'me'), null);
});

test('keeps skipping while the user had the last word in every open thread', () => {
  const waiting = state({ reviewThreads: { nodes: [thread(false, 'me'), thread(false, 'bob', 'me'), thread(true, 'me', 'bob')] } });
  assert.equal(reviewSkipReason(waiting, cfg(), 'me'), 'open-thread');
});

test('rebuilds a diff from the file list when GitHub refuses one over 300 files', () => {
  const files = [
    { filename: 'src/a.ts', status: 'modified', patch: '@@ -1,2 +1,2 @@\n keep\n-old\n+new' },
    { filename: 'src/b.ts', previous_filename: 'src/old-b.ts', status: 'renamed', patch: '@@ -3 +3 @@\n-x\n+y' },
    { filename: 'big.bin', status: 'modified' },
  ];
  const text = diffFromFiles(files);
  assert.ok(text.includes('diff --git a/src/old-b.ts b/src/b.ts'));
  const lines = filterDiff(text).split('\n');
  assert.ok(lines.includes('-2 old'));
  assert.ok(lines.includes('+2 new'));
  assert.ok(lines.includes('+3 y'));
  assert.ok(lines.includes('## big.bin'));
});

test('spots the refusal GitHub gives for diffs over 300 files', () => {
  assert.equal(isTooManyFiles(new Error('gh pr diff 1 failed: could not find pull request diff: HTTP 406: Sorry, the diff exceeded the maximum number of files (300).')), true);
  assert.equal(isTooManyFiles(new Error('gh pr diff 1 failed: HTTP 404: Not Found')), false);
});
