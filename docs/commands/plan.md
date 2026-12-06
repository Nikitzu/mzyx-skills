---
title: /plan
order: 12
group: Commands
---

# /plan

Breaks the change into small tasks in `specs/changes/<name>.tasks.md`. Each task is one complete, testable slice and names the requirements it covers:

```markdown
- [ ] **3. Refuse stale names on archive**
  - Covers: Stale delta
  - Acceptance: a change that modifies a removed name is refused and nothing changes.
  - Verify: `node --test scripts/*.test.mjs`
  - Files: `scripts/archive.mjs`, `scripts/archive.test.mjs`
```

Checkpoints sit between phases. Every requirement in the change must be covered by at least one task.
