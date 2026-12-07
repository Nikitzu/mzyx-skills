---
area: pipeline
---

# Change: plan-coverage-check

## Why

`/plan` checked only one direction: that every requirement has a task. A task that no requirement asks for slipped through as quiet scope creep, and the check fixed things as it went, so the person reviewing the plan never saw what it had found. Spec Kit's `analyze` step reports both directions before anything is built and changes nothing itself.

## Added

### Plan coverage check
WHEN `/plan` has written the tasks file THE SYSTEM SHALL report, before asking for review and without editing any file, every Added or Modified requirement no task covers and every task whose Covers names no requirement of the change, stating "none" for an empty list.

### Coverage gaps never rewrite intent
IF a task covers no requirement of the change, THEN THE SYSTEM SHALL either drop the task or propose the missing requirement to the person, and SHALL NOT edit the change file to fit the plan.
