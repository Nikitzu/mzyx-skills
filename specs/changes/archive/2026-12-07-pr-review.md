---
area: pr-review
---

# Change: pr-review

## Why

Reviewing every pull request that waits on you is slow, and the review tools that exist either run several agents per PR, which costs many tokens, or know nothing about the team's own review rules. A working local version (one reviewer, filtered diff, top three comments anchored on changed lines, an approve-or-comment result and a scheduled loop) proved the approach on real PRs. This change ships it as a generic skill anyone with the plugin can configure for their own organisations.

## Objective

A `pr-review` skill in mzyx-skills. A user runs a short setup, says which GitHub organisations and which PRs to review and what to skip, and gets:

- a single-reviewer review of each PR, in chat: a verdict and at most three `path:line` comments, each anchored on a changed line;
- approval on GitHub for a PR with no findings, when auto-approve is on;
- a scheduled loop in the Claude Code session that runs the review on every matching PR.

Users: anyone using the mzyx-skills plugin through the `mzyx` marketplace, in any GitHub organisation. Success: the three dry-run checks from the local version (a PR with an unannounced feature removal, a PR clashing with another PR and lowering focus contrast, a clean release PR) give the same verdicts and valid anchors with the plugin skill.

## Tech Stack

Node 18 or later, ES modules, no dependencies. The GitHub CLI `gh`, logged in, for every GitHub call. Claude Code's CronCreate tool for the loop.

## Commands

```bash
node skills/pr-review/scripts/pr-review.mjs config
node skills/pr-review/scripts/pr-review.mjs pending
node skills/pr-review/scripts/pr-review.mjs files <owner/repo> <number>
node skills/pr-review/scripts/pr-review.mjs diff <owner/repo> <number> [path-regex]
node skills/pr-review/scripts/pr-review.mjs overlaps <owner/repo> <number>
node --test skills/pr-review/scripts/*.test.mjs
claude plugin validate .
```

## Project Structure

```
skills/pr-review/SKILL.md                    trigger, setup, review procedure, anchor rule, result, loop
skills/pr-review/scripts/pr-review.mjs       CLI: config, pending, files, diff, overlaps
skills/pr-review/scripts/pr-review.test.mjs  node:test, recorded gh responses, no network
README.md                                    one entry for the skill
.claude-plugin/plugin.json                   0.13.0
~/.config/pr-review/config.json              user config, written by setup (outside the repo)
```

## Code Style

Pure functions over parsed data, IO only in the entry point, the same shape as the spec-driven-development scripts:

```js
export function skipReason(pr, config, me) {
  if (config.skip.drafts && pr.isDraft) return 'draft';
  if (config.skip.authors.some((name) => pr.author.includes(name))) return 'author';
  return null;
}
```

## Testing Strategy

`node --test` next to the script. Every skip rule passing and failing, author substring matching, the stale cutoff, merging the review-requested and assigned searches without duplicates, diff numbering for added and deleted lines, and each config error. `gh` output is recorded JSON passed into the pure functions, so tests never call the network. Before release, a dry run of the three known PRs with the plugin skill.

## Boundaries

- Always: anchor comments only on numbered changed lines; confirm an approval landed; say in the result what was not read.
- Ask first: adding a dependency; any GitHub write other than an approval.
- Never: post comments or request changes on GitHub; start subagents or parallel reviewers; ship organisation-specific rules or paths in the skill.

## Added

### Config file
THE SYSTEM SHALL read its settings from `~/.config/pr-review/config.json` with the fields orgs, include, skip (drafts, approvedByMe, myOpenThreads, authors, repos, labels, staleDays), autoApprove, rulesFile and schedule.

### Setup on first use
WHEN the skill runs and no config file exists, or the user asks to set up pr-review, THE SYSTEM SHALL ask for each setting one at a time with a default, then write the config file and show a summary.

### Config validation
IF the config file is missing a required field or holds a value of the wrong type, THEN THE SYSTEM SHALL name the field and stop without listing or reviewing any PR.

### GitHub CLI check
IF `gh` is not installed or not logged in, THEN THE SYSTEM SHALL stop and show the command that fixes it.

### Pending PRs
WHEN the user asks for the PRs waiting on them, THE SYSTEM SHALL list the open PRs in the configured orgs that request their review, are assigned to them, or both, as `include` says, each listed once.

### Skip drafts
WHERE skip.drafts is on THE SYSTEM SHALL leave draft PRs out of the pending list.

### Skip authors
THE SYSTEM SHALL leave out PRs whose author login contains any entry of skip.authors.

### Skip repos and labels
THE SYSTEM SHALL leave out PRs in a repository listed in skip.repos or carrying a label listed in skip.labels.

### Skip approved
WHERE skip.approvedByMe is on THE SYSTEM SHALL leave out PRs the user has approved, until that approval is dismissed.

### Skip open threads
WHERE skip.myOpenThreads is on THE SYSTEM SHALL leave out PRs with an unresolved review thread the user commented in.

### Skip stale
WHERE skip.staleDays is a number THE SYSTEM SHALL leave out PRs not updated in that many days.

### Filtered diff
WHEN the reviewer reads a PR's diff THE SYSTEM SHALL drop lockfiles, generated files, snapshots and contract JSON, number each added line with its new-file line and each deleted line with its old-file line, and leave context lines unnumbered.

### Review rules
WHEN a PR is reviewed THE SYSTEM SHALL use the repository's review guidance (`.github/instructions/*review*`, `.github/copilot-instructions.md`, the PR checklist in AGENTS.md or CLAUDE.md, CONTRIBUTING.md) and the configured rulesFile, and the built-in checklist when none exists.

### Overlapping PRs
WHEN a PR is reviewed THE SYSTEM SHALL list the other open PRs in the same repository that change any of the same files, and the reviewer SHALL raise a finding when one duplicates or conflicts with the PR under review.

### Single reviewer
THE SYSTEM SHALL review each PR in one pass by the session's own model, without subagents.

### Top three findings
WHEN a review has more than three findings THE SYSTEM SHALL keep three, ranked by user-visible defect, then contradiction of the ticket or spec, then the rest, with wider reach first within a level.

### Changed-line anchors
THE SYSTEM SHALL anchor every comment on a numbered line of the filtered diff.

### Auto-approve
WHEN a review has no findings and autoApprove is on THE SYSTEM SHALL approve the PR on GitHub and confirm the approval landed.

### Would approve
WHEN a review has no findings and autoApprove is off or the run is a dry run THE SYSTEM SHALL report "would approve" and post nothing.

### Comments in chat
WHEN a review has findings THE SYSTEM SHALL show the PR link, the verdict and each comment as `path:line` with at most three sentences labelled ACTION NEEDED, QUESTION or FYI, and post nothing to GitHub.

### Inherited CI failure
IF a failing check also fails on the base PR, THEN THE SYSTEM SHALL report it as inherited.

### Per-PR failure
IF one PR cannot be read or reviewed, THEN THE SYSTEM SHALL note it in one line and continue with the other PRs.

### Approval failure
IF an approval does not land, THEN THE SYSTEM SHALL report GitHub's error and not retry in that run.

### Review loop
WHEN the user asks to start the review loop THE SYSTEM SHALL create a session job on the configured schedule that reviews every pending PR and ends silently when there are none.

### Loop limits
WHEN the loop starts THE SYSTEM SHALL tell the user that it runs only while the session is open, returns on resume, and expires after seven days.

## Success Criteria

- `node --test skills/pr-review/scripts/*.test.mjs` passes, with a test per skip rule and per config error.
- The three dry-run checks give the same verdicts as the local version, every anchor is a changed line, and no review is posted.
- `claude plugin validate .` passes and the plugin is at 0.13.0 with a README entry.

## Clarifications

- Audience: anyone with the plugin, any org; nothing Transferz-specific in the skill.
- Setup: a setup conversation writes one config file that can also be edited by hand.
- Skips: drafts, approved by me and my open threads are on by default and can be switched off; authors (default dependabot and renovate), repos and labels are lists; staleDays is off by default and counts from the last update.
- An approval stands across later commits until dismissed.
- Rules: auto-detected repo guidance plus an optional rulesFile, with a built-in checklist as fallback.
- Scheduling: the session job only; no headless mode.
- Implementation: one Node script with node:test; `gh` is the only external tool.
- No ticket lookup in the generic skill.
- Overlapping PRs (added during build, after the first dry run missed a clash between two PRs adding the same feature): the script finds open PRs touching the same files in one call; the reviewer judges whether they clash.
- The local `~/.claude/skills/pr-review` stays until the user migrates to the plugin version.

## Open Questions

None.
