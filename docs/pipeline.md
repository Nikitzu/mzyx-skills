---
title: The pipeline
order: 2
group: Start
---

# The pipeline

Five commands take a change from a rough idea to a reviewed merge. The agent moves through them; it stops where a person has to decide.

```text
/brainstorm  ->  /spec  ->  /plan  ->  /build  ->  /ship
```

- After `/brainstorm`, you approve the design.
- Before `/build` starts, you pick how it runs.
- `/ship` gives GO or NO-GO; merging is yours.

## Specs that stay true

The pipeline keeps one living spec per area and writes each piece of work as a change against it:

```text
specs/
  <area>.md                              what the area does now
  changes/<name>.md                      the change: added, modified, removed, renamed requirements
  changes/<name>.tasks.md                the checklist /build ticks (gitignored)
  changes/archive/<YYYY-MM-DD>-<name>.md finished changes, kept as history
```

`<name>` is the ticket ID exactly as it is when there is one. Every requirement has a short name and one testable line. When a change ships, its delta is folded into the living spec in the same pull request.
