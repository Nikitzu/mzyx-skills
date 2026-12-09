# mzyx-skills

Development skills for Claude Code. They take a change from a rough idea to a
reviewed merge, and stop where a person has to decide: you approve the design,
the spec and the plan, pick how the build runs, and give the go.

The plugin is built from four upstream skill libraries, trimmed and rewired into
one pipeline:
[`superpowers`](https://github.com/obra/superpowers),
[`agent-skills`](https://github.com/addyosmani/agent-skills),
[`waza`](https://github.com/tw93/waza), and
[`mattpocock/skills`](https://github.com/mattpocock/skills).
`NOTICE` credits the source of each skill.

## Why

Both upstreams are excellent, but installing both side by side produces heavy
duplication (review/plan/test all appear in both, plus alias commands and
deprecated shims). This repo cherry-picks one canonical skill per concern and
drops everything covered by personal rules files.

Four-layer model:

- **Process layer (superpowers).** How work flows. Brainstorm → plan →
  execute → verify → review → finish. Lifecycle scaffolding.
- **Domain layer (agent-skills).** How to do the work in each phase. TDD,
  debugging, simplification, performance, shipping. Content checklists.
- **Discipline layer (waza).** Sharper opinions on think/design/check/hunt
  plus standalone utilities for research (`/learn`), URL fetch (`/read`),
  prose polish (`/write`), and config audit (`/health`). Eight skills, each
  a single habit with a clear trigger.
- **Design layer (mattpocock/skills).** Vocabulary and primitives for thinking
  before building: `grilling` (one-question-at-a-time interview),
  `codebase-design` (deep modules, seams, leverage), `prototype` (throwaway
  code that answers one question), and `wayfinder` (charting work too big for
  one session). Their sharpest ideas are also grafted into existing skills:
  loop-before-hypothesis in `hunt`, the Fowler smell baseline and a separate
  spec axis in `code-review-and-quality`, expand-migrate-contract in
  `writing-plans`, the triage state machine in `check`, and skill design
  theory in `writing-skills`.

## Slash command flow

The pipeline. Each command invokes one or more skills. Commands ship in `.claude/commands/`; specialist agents in `agents/`.

```
/brainstorm  →  /spec  →  /plan  →  /build  →  /ship
   (sp)         (as+sp)   (sp)     (asks!)    (inline+sp)
```

Since 0.8.0 the pipeline works on **change files and living specs**, an idea borrowed from OpenSpec without depending on it:

```
specs/
  <area>.md                              living spec: what the area does now
  changes/<name>.md                       the delta: Added, Modified, Removed, Renamed requirements
  changes/<name>.tasks.md                 the checklist /build ticks (gitignored)
  changes/archive/<YYYY-MM-DD>-<name>.md  finished changes, kept as history
```

`<name>` is the ticket ID exactly as it is when there is one (`specs/changes/ARG-262.md`), the same as the branch name. Since 0.9.0 a change is one file; a change folder from 0.8 (`specs/changes/<name>/change.md`) still validates and archives.

- `/spec` writes the delta with named EARS requirements and runs `validate.mjs` before asking for approval.
- `/plan` writes `<name>.tasks.md`: checkbox tasks naming the requirements they cover, with an exact Verify command each.
- `/build` resumes at the first unticked task and ticks each one after it is verified and committed.
- `/ship` maps every changed requirement to evidence (none means NO-GO), then `archive.mjs` folds the delta into `specs/<area>.md` in the same pull request. On NO-GO it appends each blocker as a new task to the change's tasks file, never rewriting the spec, so `/build` picks up where it stopped. In a repository reviewed with plumb, plumb's `check` must be clear before GO, and `/ship` never approves.

The two scripts are plain Node with no dependencies, in `skills/spec-driven-development/scripts/`; run their tests with `node --test skills/spec-driven-development/scripts/*.test.mjs`.

| Command | Skills / agents invoked | Source |
| --- | --- | --- |
| `/brainstorm` | `mzyx-skills:brainstorming` | sp |
| `/spec` | `mzyx-skills:brainstorming` (if fuzzy) → `mzyx-skills:spec-driven-development` | sp + as |
| `/plan` | `mzyx-skills:writing-plans` (writes `specs/changes/<name>.tasks.md`) | sp |
| `/build` | **Asks which mode first**, unless it was already chosen: parallel teammates / separate session / inline solo. Resumes at the first unticked task. Each mode pairs `mzyx-skills:test-driven-development` + `mzyx-skills:verification-before-completion` per task; the parallel mode starts teammates, and loads a `using-teams` skill when the session has one. | sp + as |
| `/ship` | The pre-merge gate, inline with no subagents: one review of the diff (correctness, security, tests, docs) → `mzyx-skills:verification-before-completion` → plumb check when the repo uses plumb → spec coverage (evidence per changed requirement) → GO / NO-GO + rollback → archive the change, or append the gaps as tasks | inline + sp |

Review, TDD, and simplification flow through skill auto-trigger on natural language ("review my changes", "write a failing test", "simplify this") — no wrapper commands needed.

(`sp` = superpowers, `as` = agent-skills.)

**Discipline-layer skills (waza)** ship without command stubs — invoke directly via the namespaced skill name or rely on auto-trigger:

| Skill | When |
| --- | --- |
| `mzyx-skills:think` | rough idea → decision-complete plan before code |
| `mzyx-skills:design` | UI direction-lock + screenshot iteration |
| `mzyx-skills:color-rule` | derive a palette from one main colour with the golden ratio: accent, complementary tint and dark contrast |
| `mzyx-skills:check` | solo diff review + verification, then commit, release and push (`/ship` is the gate before merge) |
| `mzyx-skills:hunt` | hypothesis-first root-cause debugging |
| `mzyx-skills:learn` | six-phase research → publish workflow |
| `mzyx-skills:read` | fetch URL/PDF as clean Markdown |
| `mzyx-skills:write` | strip AI-pattern prose |
| `mzyx-skills:health` | Claude Code config-stack audit |

**Review & orchestration skills (builder)** — also command-free, auto-triggered or invoked by name:

| Skill | When |
| --- | --- |
| `mzyx-skills:pr-review` | one reviewer for the PRs waiting on you in the orgs you configure: approves clean ones, shows `file:line` comments in chat, optional scheduled loop (needs the GitHub CLI) |
| `mzyx-skills:visual-recap` | turn a PR/branch/diff into a local interactive recap before line-by-line review |
| `mzyx-skills:agent-watchdog` | audit another agent's session, PR, or branch against what was actually asked |
| `mzyx-skills:plan-arbiter` | two or more competing plans exist → one decision memo and execution path |
| `mzyx-skills:stay-within-limits` | pace multi-wave subagent work against the 5-hour and weekly usage windows |
| `mzyx-skills:plow-ahead` | explicit autonomy override for unattended runs — type-only, never auto-fires |

Skills also auto-trigger on natural language as in the original repos — e.g. saying "fix this bug" still fires `hunt`. Commands are explicit verbs for the structured pipeline, not the only entry point.

## Lifecycle map

| Stage                          | Skill                                       | Source        |
| ------------------------------ | ------------------------------------------- | ------------- |
| Session start                  | `using-skills`                              | superpowers   |
| Explore intent                 | `brainstorming`                             | superpowers   |
| Show mockups or diagrams       | `visual-companion`                          | superpowers   |
| Spec (multi-file, ambiguous)   | `spec-driven-development`                   | agent-skills  |
| Plan (clear-enough)            | `writing-plans`                             | superpowers   |
| Implement (this session)       | `subagent-driven-development`               | superpowers   |
| Implement (separate session)   | `executing-plans`                           | superpowers   |
| Write code (logic / bug / change) | `test-driven-development`                | agent-skills  |
| Hit a bug / unexpected error   | `hunt`                                      | waza          |
| UI / frontend                  | `frontend-ui-engineering`                   | agent-skills  |
| Refactor / clean up            | `code-simplification`                       | agent-skills  |
| Pre-claim done                 | `verification-before-completion`            | superpowers   |
| Self-review                    | `code-review-and-quality`                   | agent-skills  |
| Perf concern                   | `performance-optimization`                  | agent-skills  |
| Record decision                | `documentation-and-adrs`                    | agent-skills  |
| Write / edit a skill           | `writing-skills`                            | superpowers   |
| Plan / pressure-test design    | `think`                                     | waza          |
| UI direction lock              | `design`                                    | waza          |
| Solo review + verify           | `check`                                     | waza          |
| Hypothesis-first debug         | `hunt`                                      | waza          |
| Polish prose                   | `write`                                     | waza          |
| Multi-source research          | `learn`                                     | waza          |
| Fetch URL / PDF                | `read`                                      | waza          |
| Audit Claude Code config       | `health`                                    | waza          |
| Stress-test a decision         | `grilling`                                  | pocock        |
| Shape a module / place a seam  | `codebase-design`                           | pocock        |
| Answer a design question fast  | `prototype`                                 | pocock        |
| Chart work bigger than one session | `wayfinder`                             | pocock        |
| Review a large diff at altitude | `visual-recap`                          | builder       |
| Audit another agent's run      | `agent-watchdog`                            | builder       |
| Reconcile competing plans      | `plan-arbiter`                              | builder       |
| Pace work against usage limits | `stay-within-limits`                        | builder       |
| Run unattended, decide as you go | `plow-ahead`                           | builder       |

## Install

### Recommended — install as a plugin

This is the right install path. All skill cross-references in this repo use the `mzyx-skills:` prefix, which only resolves correctly when the plugin is loaded by name.

```bash
/plugin marketplace add Nikitzu/mzyx-marketplace
/plugin install mzyx-skills@mzyx
```

`mzyx` is the marketplace name, not a repo name. The index lives at
[Nikitzu/mzyx-marketplace](https://github.com/Nikitzu/mzyx-marketplace) and also
carries `mzyx-media-skills`. This repo no longer ships its own marketplace file;
the older `nikitzu-skills` marketplace is retired.

After install, skills appear as `mzyx-skills:brainstorming`, `mzyx-skills:test-driven-development`, etc. in the listing, and these slash commands become available:

- Pipeline commands (sp/as): `/brainstorm` `/spec` `/plan` `/build` `/ship`
- Discipline skills (wz): `mzyx-skills:think` · `design` · `check` · `hunt` · `write` · `learn` · `read` · `health` (no command stubs — invoke namespaced or rely on auto-trigger)

### Alternative — symlink into `~/.claude/skills/`

Skills only, no commands. Bare names (no `mzyx-skills:` prefix) — cross-references inside skills will fail to resolve unless the prefix matches your install path, so prefer the plugin install above.

```bash
git clone https://github.com/Nikitzu/mzyx-skills.git ~/Code/mzyx-skills
ln -s ~/Code/mzyx-skills/skills/* ~/.claude/skills/
```

## Updating from upstream

This repo is a curated fork. To pull selective updates from upstream:

```bash
git remote add upstream-superpowers https://github.com/obra/superpowers.git
git remote add upstream-agent-skills https://github.com/addyosmani/agent-skills.git
git remote add upstream-waza https://github.com/tw93/waza.git

git fetch upstream-superpowers
git fetch upstream-agent-skills
git fetch upstream-waza

# See what changed in skills you actually use
git log --oneline HEAD..upstream-superpowers/main -- skills/
git log --oneline HEAD..upstream-agent-skills/main -- skills/
git log --oneline HEAD..upstream-waza/main -- skills/

# Cherry-pick selectively (one file at a time keeps drift minimal)
git checkout upstream-superpowers/main -- skills/brainstorming/SKILL.md
git checkout upstream-agent-skills/main -- skills/test-driven-development/SKILL.md
```

Cherry-pick over merge. A merge would drag in the skills and behaviours
explicitly removed here.

**Waza re-strip on update.** After cherry-picking from `upstream-waza`, re-run the strip pass to remove the 🥷 emoji preamble and Chinese trigger phrases before committing — the original waza skills carry both, and they have no purpose in this fork.

## Excluded — and why

See `NOTICE` for the full exclusion list.

## License

MIT — see `LICENSE`. All upstream attributions preserved.
