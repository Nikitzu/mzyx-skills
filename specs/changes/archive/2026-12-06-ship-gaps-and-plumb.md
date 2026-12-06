---
area: pipeline
---

# Change: ship-gaps-and-plumb

## Why

A NO-GO from `/ship` was only a report: the missing work lived in prose and `/build` had nothing to resume. And in a repository reviewed with plumb, `/ship` decided without plumb's verdict, so a change could get GO while plumb still held it for a person.

## Added

### NO-GO appends gaps
WHEN `/ship` issues NO-GO on a change with a tasks file THE SYSTEM SHALL append each blocker as a new unticked task, with `Covers`, `Acceptance`, `Verify` and `Files`, under a `## Gaps from /ship <date>` heading at the end of `specs/changes/<name>.tasks.md`, and point to `/build`.

### Gaps never rewrite intent
WHEN `/ship` appends gaps THE SYSTEM SHALL NOT edit the change file, the living spec, or any existing task.

### plumb verdict in ship
WHERE the repository has `.plumb/rules.yaml` and `plumb` is installed THE SYSTEM SHALL run `plumb runner` and `plumb check` before deciding, and SHALL issue NO-GO while `plumb check` reports anything that needs a person.

### No agent approval
THE SYSTEM SHALL NOT run `plumb approve` or write any approval on the user's behalf during `/ship`.
