---
area: pr-review
---

# Change: no-obvious-comments

## Why

Comments that repeat what the author already knows, such as a release order the description states or the values a test asserts, cost the author time and teach them to skim every comment.

## Added

### No obvious comments
THE SYSTEM SHALL NOT raise as a comment a release or deploy order, a merge prerequisite or a follow-up that the description or a reply already states, nor test fixtures, sample data or the values a test asserts.

## Clarifications

- This overrides repository guidance that asks to check a stated merge prerequisite; such a point may appear in one line of the result, never as a comment.
