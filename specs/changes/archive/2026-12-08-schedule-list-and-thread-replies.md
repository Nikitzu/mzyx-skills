---
area: pr-review
---

# Change: schedule-list-and-thread-replies

## Why

The loop should run three times a weekday, at 9:00, 13:00 and 16:50, which one cron expression cannot say. And a PR with the user's unresolved comments was skipped even after the author answered them, so replies waited until the user went looking.

## Added

### Several schedules
WHERE schedule is a list of cron expressions THE SYSTEM SHALL accept it, check each entry, and use `0 9,13 * * 1-5` and `50 16 * * 1-5` as the default.

## Modified

### Skip open threads
WHERE skip.myOpenThreads is on THE SYSTEM SHALL leave out PRs where the user has unresolved review threads and the last comment in every one of them is the user's, and review the PR again once any of those threads has a reply.

### Review loop
WHEN the user asks to start the review loop THE SYSTEM SHALL create one session job per configured schedule entry, each reviewing every pending PR and ending silently when there are none.

## Clarifications

- Schedule: 9:00, 13:00 and 16:50 on weekdays, three runs a day; minute 50 cannot share an expression with minute 0, hence a list.
- A single string still works as a one-entry schedule.
- A reply means any later comment in the thread, from anyone. A resolved thread never blocks.
