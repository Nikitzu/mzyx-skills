---
title: /ship
order: 14
group: Commands
---

# /ship

The gate before a merge. It reviews the diff once (correctness, security, tests, docs), runs the tests and the build, and maps every changed requirement to evidence: a test name, or a command and the line of output that proves it. A requirement without evidence means NO-GO.

- **In a repository reviewed with plumb**, it runs plumb's check first, and anything plumb says needs a person blocks GO. It never approves on your behalf.
- **On NO-GO**, it appends each blocker as a new task to the change's tasks file and points back to `/build`. It never edits the spec to fit the code.
- **On GO**, it folds the change into the living spec and archives it, in the same pull request.

GO comes with a rollback plan. Whether to merge is your call.
