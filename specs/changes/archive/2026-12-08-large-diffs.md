---
area: pr-review
---

# Change: large-diffs

## Why

GitHub refuses to produce the diff of a pull request that changes more than 300 files, so the review could not read such a PR at all.

## Added

### Large diffs
WHEN GitHub refuses a pull request's diff because it changes more than 300 files THE SYSTEM SHALL build the diff from the pull request's file list, which covers up to 3000 files, and filter and number it the same way.

## Clarifications

- Files whose patch GitHub omits (binary or very large) appear with their path and no lines.
