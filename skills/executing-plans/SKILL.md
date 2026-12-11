---
name: executing-plans
description: "Executes a written implementation plan in a separate session with human review checkpoints between phases. Use for long-horizon work needing explicit gates. Not for in-session parallel task dispatch (use subagent-driven-development)."
---

# Executing Plans

## Overview

Load plan, review critically, execute all tasks, report when complete.

**Announce at start:** "I'm using the executing-plans skill to implement this plan."

**Note:** Tell your human partner that Superpowers works much better with access to subagents. The quality of its work will be significantly higher if run on a platform with subagent support (such as Claude Code or Codex). If subagents are available, use mzyx-skills:subagent-driven-development instead of this skill.

## The Task File

The plan is `specs/changes/<name>.tasks.md` (for a spec started before 0.8.0, `tasks/plan.md`). Its checkboxes are the progress record:

- **Resume:** start at the first unticked task. Ticked tasks are done; do not redo them.
- **Tick on verified:** tick a task (`- [ ]` to `- [x]`) only after its Verify command passed and its commit landed. Never tick ahead.
- **Nothing left:** if every box is ticked, say so and point to `/ship` instead of starting work.

## The Process

### Step 1: Load and Review Plan
1. Read the task file and find the first unticked task
2. Review critically - identify any questions or concerns about the plan
3. If concerns: Raise them with your human partner before starting
4. If no concerns: Create TodoWrite for the unticked tasks and proceed

### Step 2: Execute Tasks

For each task:
1. Mark as in_progress
2. Implement it test first (mzyx-skills:test-driven-development)
3. Run its Verify command and commit
4. Tick its box in the task file, then mark it completed

A box is ticked only when all of this is true, with evidence from this session and not from the diff looking right:
- Every test the task names exists, ran in this task, and you read its output.
- The Verify command was the last thing run for the task, and it passed.
- Each Acceptance line was compared against real output.
- Anything you did differently from the task is written under it as a one-line note with the reason.

The task file is the record, not your memory. After a compaction, trust the ticked boxes and the commits behind them, and resume at the first unticked task.

### Step 3: Complete Development

After all tasks complete and verified, run the project's test suite, then commit and either merge to the base branch, push and open a PR, or hand the branch back to the user — whichever matches the agreed workflow.

## When to Stop and Ask for Help

**STOP executing immediately when:**
- Hit a blocker (missing dependency, test fails, instruction unclear)
- Plan has critical gaps preventing starting
- You don't understand an instruction
- Verification fails repeatedly

**Ask for clarification rather than guessing.**

## When to Revisit Earlier Steps

**Return to Review (Step 1) when:**
- Partner updates the plan based on your feedback
- Fundamental approach needs rethinking

**Don't force through blockers** - stop and ask.

## Remember
- Review plan critically first
- Follow plan steps exactly
- Don't skip verifications
- Reference skills when plan says to
- Stop when blocked, don't guess
- Never start implementation on main/master branch without explicit user consent

## Integration

**Required workflow skills:**
- **mzyx-skills:writing-plans** - Creates the plan this skill executes
