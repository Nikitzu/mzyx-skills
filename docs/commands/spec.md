---
title: /spec
order: 11
group: Commands
---

# /spec

Writes the change file `specs/changes/<name>.md`: why it is needed, then only the requirement changes it makes. Each requirement is a named heading with one line in EARS form, so each one maps to one test:

```text
### Reset link expiry
WHILE a reset link is expired THE SYSTEM SHALL reject it and prompt to request a new one.
```

A change that starts a new area also covers the objective, commands, project structure, code style, testing strategy and boundaries. Every clarification is recorded in the change. A validator runs before you are asked to approve, and the change is committed once you do.
