---
area: pr-review
---

# Change: last-run-before-five

## Why

Nothing may run after 17:00. Claude Code delays each scheduled job by a fixed offset of up to 30 minutes, so a 16:50 job could fire at 17:20.

## Modified

### Several schedules
WHERE schedule is a list of cron expressions THE SYSTEM SHALL accept it, check each entry, and use `0 9,13 * * 1-5` and `20 16 * * 1-5` as the default, so the last run lands between 16:20 and 16:50.

## Clarifications

- The offset is fixed per job and at most 30 minutes; 16:20 plus 30 minutes is 16:50, the latest the last run may start.
