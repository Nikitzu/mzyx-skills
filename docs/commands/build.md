---
title: /build
order: 13
group: Commands
---

# /build

Works through the tasks file. It asks how to run first, unless you already chose:

- **Parallel teammates** for independent tasks.
- **Separate session** with review checkpoints between phases.
- **Inline** in the current session.

Every task follows the same discipline: a failing test, the smallest change that passes, the full suite, the build, evidence before claiming it is done, a commit, then a tick in the tasks file. `/build` resumes at the first unticked task.
