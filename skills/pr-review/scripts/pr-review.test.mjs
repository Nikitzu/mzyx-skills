import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfig, ConfigError, DEFAULT_CONFIG, filterDiff, fileStats } from './pr-review.mjs';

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
