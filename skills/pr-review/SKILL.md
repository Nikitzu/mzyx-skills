---
name: pr-review
description: Single-reviewer, token-lean review of GitHub pull requests, with a scheduled loop that reviews every PR waiting on you in the orgs you configure, approves the clean ones and shows file:line comments in chat for the rest. Use whenever the user asks to review a PR, pastes a github.com pull URL, asks to go through the PRs waiting on them, or wants to set up, start or stop the review loop, even if they don't say "skill". - review this PR, review my PRs, PRs waiting on me, start the review loop, set up pr-review
---

# PR review

You are the only reviewer. Don't start subagents or parallel reviewers: the user pays for every token, and one careful pass over a filtered diff catches what a fleet of agents would, at a fraction of the cost. For the same reason, read only what the steps below ask for.

Script: `node <skill dir>/scripts/pr-review.mjs` with `config`, `pending`, `files <owner/repo> <n>`, `diff <owner/repo> <n> [path-regex]` or `overlaps <owner/repo> <n>`. `<skill dir>` is the base directory shown when this skill loads. It needs the GitHub CLI, logged in; when it says how to fix that, pass the message on and stop.

## Setup

Run setup when `pr-review.mjs config` reports no config, or when the user asks to set up pr-review. Ask one question at a time, showing the default in brackets so the user can accept it:

1. GitHub organisations to review (no default; at least one).
2. Which PRs: `review-requested`, `assigned`, or both [both].
3. Skip drafts [yes], PRs you already approved [yes; an approval stands until it is dismissed], PRs waiting on the author, meaning you have unresolved comment threads and nobody has replied to any of them yet [yes; a reply puts the PR back in review].
4. Authors to skip; a login containing the name matches [dependabot, renovate].
5. Repos to skip, as `owner/repo` or `repo` [none]; labels to skip [none].
6. Skip PRs with no update in N days [off].
7. Approve PRs with no findings automatically [yes].
8. An extra rules file applied to every review, such as a team checklist [none].
9. Loop schedule as one cron expression or a list of them [`0 9,13 * * 1-5` and `20 16 * * 1-5`: 9:00, 13:00 and 16:20 on weekdays; Claude Code delays each job by up to 30 minutes, so a 16:20 run still lands before 17:00].

Write the answers to `~/.config/pr-review/config.json` with this shape, then run `pr-review.mjs config` and show the summary it prints:

```json
{
  "orgs": ["acme"],
  "include": ["review-requested", "assigned"],
  "skip": { "drafts": true, "approvedByMe": true, "myOpenThreads": true, "authors": ["dependabot", "renovate"], "repos": [], "labels": [], "staleDays": null },
  "autoApprove": true,
  "rulesFile": null,
  "schedule": ["0 9,13 * * 1-5", "20 16 * * 1-5"]
}
```

The user can also edit the file by hand; `config` names any field that is wrong.

## Which PRs

For "my PRs" or "PRs waiting on me", run `pr-review.mjs pending`. Each line is `<url> <headSha>` for a PR to review, or `<url> error: <message>` for one it could not read: report that in one line and carry on with the rest. For a URL the user gives, review that PR whatever the config says.

## Review one PR

1. **Facts, one call each:**
   - `gh pr view <n> -R <repo> --json title,body,baseRefName,headRefOid,author`: keep the body's first 1500 characters.
   - `gh pr checks <n> -R <repo>`: keep only failing lines. If a check fails and the base is another PR's branch, check that PR too; when it fails there as well, call the failure inherited, so the author isn't blamed for it.
   - `pr-review.mjs overlaps <repo> <n>`: other open PRs changing the same files. When one adds the same feature or makes a conflicting change, raise it as a finding: whichever merges second will conflict, and two versions of one API are worse than either.
2. **Rules, once per session per repo:** the first of the repository's review guidance files that exists on its default branch, read with `gh api`: `.github/instructions/` files with "review" in the name, `.github/copilot-instructions.md`, the PR checklist in `AGENTS.md` or `CLAUDE.md`, `CONTRIBUTING.md`. Add the config's `rulesFile` when it is set. With neither, use the built-in checklist below. Team guidance holds the conventions that make a review worth reading.
3. **Diff:** run `pr-review.mjs files <repo> <n>` first. Up to about 60k characters of kept changes, read `pr-review.mjs diff <repo> <n>` whole. Above that, read hooks, helpers, API, pages and anything shared first, through the path-regex argument, and say in the result which parts you read. The script drops lockfiles, generated code, snapshots and contract JSON, which are large and rarely where bugs are.
4. **Verify before you claim:** check each finding against the code it depends on: a few lines through `gh api` or `git show`, or a package's source. Drop findings you cannot confirm, or label them QUESTION. Check that removed code was not simply moved (it reappears as added lines elsewhere in the diff). A wrong comment costs the author more time than a missed nit.
5. **Drop what the author already knows:** assume the developer knows their own plan and their tests. Don't comment on release or deploy order, merge prerequisites or follow-ups the description or a reply already states, or on test fixtures, sample data and the values a test asserts. This holds even when the repository's guidance asks to check a stated prerequisite: at most, mention it in one line of the result, never as a comment. A comment must tell the author something they don't know.
6. **Rank and cut:** find every issue, then keep the top 3 by impact: a defect users see, then a contradiction of the linked ticket, contract or spec, then the rest. Within each level, reach decides: a change to the theme, tokens or a shared component touches every screen that uses it, so it outranks an issue inside one component. Authors act on three comments; they skim fifteen.

**Built-in checklist**, when the repository has no guidance:
- Correctness: wrong conditions, unhandled empty or error states, off-by-one, time zones, races.
- Security: secrets, injection, missing authorisation checks, personal data in logs.
- Tests: new logic without a test, tests that don't assert what their name says.
- Scope: changes the description doesn't mention, behaviour removed without saying so.

## Anchor rule

A comment goes only on a numbered line from `pr-review.mjs diff`, because GitHub accepts comments only on lines inside the diff:
- `+N`: the new file's line N. Write it as `path:N` followed by "(added line)".
- `-N`: the old file's line N. Write it as `path:N` followed by "(removed line)"; GitHub shows it on the left side.

Always name which one it is: in GitHub's split view the same number on the other side is a different line, often a blank one.

Unnumbered lines are context; don't anchor on them. When a file has only deletions, use its `-N` line or an added line elsewhere that belongs to the same change.

## Approve or comment

- **No findings, autoApprove on:** approve with `gh pr review <n> -R <repo> --approve`, then confirm it landed (`gh pr view <n> -R <repo> --json reviews --jq '.reviews[-1].state'` reads APPROVED). One PR at a time. If it did not land, report GitHub's error and don't retry in this run.
- **No findings, autoApprove off, or a dry run** (the user says "dry run", or you are being tested): post nothing and write "would approve".
- **Any finding** (FYI included): don't approve; show the comments in chat and let the user post them.
- Never post comments or request changes on GitHub yourself.

## Result, in chat

Per PR, in this order:

- The link, then the action: **approved**, **would approve**, or **comments**. Note inherited red CI in one line.
- Each comment: `path:line` in bold code followed by "(added line)" or "(removed line)", then a code block with at most three short sentences, plain and lowercase, starting with `ACTION NEEDED:`, `QUESTION:` or `FYI:`.
- One closing line: what you did not read or run.

**Example:**

https://github.com/acme/web/pull/12: **comments**

**`src/users/hooks/useUserRows.ts:21`** (added line)
```
FYI: name and email searches each fetch at most 100 users and page in the browser, so an org with more matches silently loses the rest.
```

Not read: tests and stories.

## Loop

When the user asks to start the review loop, read `schedule` from `pr-review.mjs config` and create one recurring CronCreate job per entry (a single cron expression cannot mix minutes, so 9:00 and 16:20 need two jobs), each with this prompt: "PR review loop: run `node <skill dir>/scripts/pr-review.mjs pending` (use the real path). If it prints nothing, end the turn with no message. Otherwise use the pr-review skill to review each PR it lists, one at a time." Fill in the real script path when you create the job.

Then tell the user, because none of it is obvious:
- The job runs only while this Claude Code session is open and idle; a run that falls while the session is closed is skipped, not made up.
- Resuming the session (`claude --resume` or `--continue`) brings the job back; choosing "Exit and stop tasks" deletes it.
- It expires after seven days; ask to start the review loop again then.
- To stop it, ask to stop the review loop: delete every loop job with CronDelete.
