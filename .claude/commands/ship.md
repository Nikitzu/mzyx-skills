---
description: The pre-merge gate - one inline review of the change, evidence for every spec requirement, then GO or NO-GO and archive
---

`/ship` is the last step before a change merges. It runs in this session, with no subagents: you review the change yourself, prove each spec requirement with evidence, and decide GO or NO-GO. Run it on the pull request before anyone merges it; after the merge it can no longer stop anything.

## Step 1: Read the change

Read the real diff against the base branch (`git diff <base>...HEAD`), not a summary of it, and the change file if there is one (`specs/changes/<name>.md`).

## Step 2: Review it inline

Go through the diff once with these questions, and write down every finding with `file:line` and a rating (Critical, Important or Minor):

1. **Correctness.** Edge inputs, error paths, anything the change silently skips or drops.
2. **Security.** Untrusted input reaching paths, commands or prompts; secrets and personal data; what the change lets someone write or read that they could not before.
3. **Tests.** Is each new behaviour covered by a test that would fail without it? Which edge cases have none?
4. **Readability and architecture.** Only what makes the code wrong or hard to change, not style.
5. **Infrastructure and docs.** Env vars, migrations, flags, workflows, and any instructions or docs that now describe the old behaviour.

## Step 3: Run the checks

Invoke `mzyx-skills:verification-before-completion`: run the tests, build and lint on this branch and read their output. A green CI badge is not enough.

## Step 3b: plumb's verdict, when the repository uses plumb

If the repository has `.plumb/rules.yaml` and `plumb` is installed, run `plumb runner` once, then `plumb check`. `plumb check` exits 0 only when nothing needs a person. Otherwise every item it reports is a blocker, quoted as plumb gives it, and the verdict is NO-GO.

Never run `plumb approve` and never write an approval for the user. Approving is the person's step, from their own terminal. Without `.plumb/rules.yaml` or without `plumb`, skip this step and say so in one line.

## Step 4: Evidence for the spec

If there is a change file, give every requirement in its `## Added` and `## Modified` sections one row:

| Requirement | Evidence |
|---|---|
| [name] | [test name and file, or the command run and the line of its output that proves it] |

Evidence must come from this branch, after the last change. "The code looks right" is not evidence. **A requirement without evidence makes the verdict NO-GO.**

## Step 5: Decide

```markdown
## Ship Decision: GO | NO-GO

### Blockers (must fix before merge)
- [Critical finding + file:line, a requirement without evidence, or an item plumb check reports]

### Recommended fixes
- [Important finding + file:line]

### Spec coverage
- [The Step 4 table, or "no change file"]

### Rollback plan
- Trigger: [what signals a rollback]
- Procedure: [exact steps]
```

A Critical finding means NO-GO unless the user explicitly accepts the risk. The rollback plan is required for GO.

## Step 5b: On NO-GO, append the gaps

When the verdict is NO-GO and the change has a tasks file (`specs/changes/<name>.tasks.md`), append one new unticked task per blocker at the end of that file, under `## Gaps from /ship <YYYY-MM-DD>`, in the usual task shape: `Covers`, `Acceptance`, `Verify` (an exact command) and `Files`. Then point to `/build`, which resumes at the first unticked task.

Append only. Do not edit the change file, the living spec, or any existing task, even when the code looks like a better answer than the spec: that is a decision for the user, made through `/spec`. Without a tasks file, list the blockers in the decision and stop.

## Step 6: Archive after GO

On GO, when there is a change file, run `node <skill dir>/scripts/archive.mjs specs/changes/<name>.md`, where `<skill dir>` is the base directory of the `spec-driven-development` skill. It folds the deltas into `specs/<area>.md` and moves the change and its tasks file to `specs/changes/archive/<date>-<name>.md` and `<date>-<name>.tasks.md`, or changes nothing if anything fails. Commit the result in the same pull request. Never edit a requirement in `specs/<area>.md` by hand. The archive moves requirements only, so when the change makes a line in the prose sections untrue (Objective, Boundaries and the like), correct that line by hand in the same commit and note it in the change's Clarifications.
