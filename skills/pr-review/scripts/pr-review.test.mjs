import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfig, ConfigError, DEFAULT_CONFIG } from './pr-review.mjs';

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
