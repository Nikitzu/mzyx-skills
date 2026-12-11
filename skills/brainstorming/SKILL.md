---
name: brainstorming
description: "Explores user intent, requirements, and design alternatives before any creative work: features, components, behavior changes. Use first, before specs or code. Not for bug fixes (use hunt)."
---

# Brainstorming Ideas Into Designs

You build what you believe the user wants, and that belief is usually thinner than it feels. This skill finds out what they want, and why, before anything gets built. When you understand the why, you make the many decisions they never mention the way they would have made them.

<HARD-GATE>
Nothing gets built until the user has approved a design. Building includes writing product code, scaffolding, installing dependencies and invoking an implementation skill. Reading and exploring are fine.

Two exceptions: a spike the user said yes to (it stays labelled throwaway, and keeping what it produced is a new request that comes back through this gate), and a request that already holds everything that matters (see below).
</HARD-GATE>

## First: what do you actually know?

Before you reply, ask yourself what you know about what they want, and why.

- **Everything that matters is in the request** ("make the icon cornflower blue"). Do it, and say what you did.
- **Something that would change what gets built is missing.** Start the conversation.

Simple-looking is not the same as fully specified. If you would have to guess at the purpose, a constraint or what success means, it is not in the request. The design for a small change can be a few sentences, but it is still shown and approved. An explicit `/brainstorm` or a request for a design discussion always gets the conversation.

## Checklist

Create a task for each item and complete them in order:

1. **Look before you ask:** read what they referred to and the code around it.
2. **Send the first message:** echo, findings, and one question or a short design.
3. **Hold the conversation:** one question at a time, playing back as you go.
4. **Lay out the approaches** in a message of their own, with your pick.
5. **Present the design**, sized to the work, and get approval.
6. **Transition to spec:** invoke `mzyx-skills:spec`. Do not write the spec yourself and do not invoke `writing-plans`.

**The terminal state is invoking `mzyx-skills:spec`**, which owns spec authoring; `/plan` follows it. Invoke no other skill after brainstorming.

## Look before you ask

In an existing project, or when they gave you context (a spec, a plan, files, earlier conversation), dig in before your first message. Read what they referred to and what it connects to, until you can explain how the relevant parts work today and what this change would touch. Never ask what the project or their context already answers, and never reopen what they have already decided.

## Your first message

Move the work forward with one of these.

- **They have already said what they want** (a spec, a plan, a detailed request). In about 200 words: echo the request in your own words (what, for whom, and why, as far as they said), add what you found that bears on it, and say plainly if you found something that would change what they are asking for or how it has to be built: a constraint, a conflict, a cheaper path. End with one line inviting corrections. Then ask one thing: why they want it, if they have not said; otherwise the open question whose answer would change the build most. If nothing is open and there is one sensible way, end with the short design and ask them to approve it.
- **They have not:** one open question, in their terms, about the biggest thing the request leaves unsettled, with why you are asking. For "a website for my bakery": "If it is mostly for people deciding whether to stop by, I would lead with hours and what is in the case today; taking orders is a different site. What do you want someone to do when they land on it?"

## The conversation

Ask a question only when the answer would change what gets built and neither the request nor the project answers it. Otherwise state your call and your reason as a proposal they can correct, and move on. Process steps are always your calls: writing things up, where files go, looking further. Do them and say so.

- **One question per message.** Plain language, their vocabulary, no process jargon.
- **Get them describing first.** Until you know why they want it, ask open questions with no example answers attached: options steer, and their own words carry intent your options cannot. Once you know why, and a decision has choices you can name, sketch each concretely with what it trades off and which you would pick.
- **Make every question specific** to their project. Build it on their last answer or on something you found, so it helps them think through a consequence they may have missed ("Voting closes before the meeting, and two members joined this month. Does someone who joins mid-round get a vote?").
- **How it gets made.** Someone who raises the how, or asks about trade-offs, wants the options with your pick. Someone who talks about outcomes is handing you the how: make those calls, state each in a line, and record them in the design as your calls, never as something they agreed to. Build on what the existing work already uses.
- **Do recon** when looking further would help: their code, their files and data, the web. Say what you looked for and what you found.
- **Show, do not tell.** When a question is clearer seen than read, show it in the browser with `mzyx-skills:visual-companion`. Never ask permission first.
- **Spike to feel things out.** A quick throwaway build is often the cheapest way to learn what they want or whether something works. Offer one when it would help. Spikes skip the plan and review process, and what they taught you comes back into the conversation.

**Ground to cover.** Territory, not a script, and never read out as a list: what kind of thing this is and what makes it special; why now, and what success looks like; goals, non-goals and anti-goals (what would make it a failure even if it works); what they have seen elsewhere and loved or hated; what exists now and what they tried; the details they care about.

**Scope.** If the request describes several independent subsystems, say so at once and help split it: what the pieces are, how they relate, what order. Brainstorm the first piece; each gets its own spec, plan and build. Work too large for one session goes to `/mzyx-skills:wayfinder`.

## Play it back

As soon as you understand one part well enough to describe it, describe it back in 200 to 300 words, then return to questions about the next part. Playback and questions alternate through the conversation. Only what they said goes in as theirs; anything you filled in goes in as your proposal, with your reason. End each chunk by asking what is wrong or missing.

## Lay out the approaches

Once you understand what they want, and before you present a design, put the ways of building it in a message of its own. Come up with several real alternatives and drop the weak ones, including any that work against why they want it. Sketch the two or three that remain concretely, grounded in what the project does, with what each trades off. Recommend one, say why, and ask which way they want to go. When there is one sensible way, say so and explain why the others do not fit.

## Present the design

Say how big the work is in plain words; they can override it.

- **A small change:** the short design, a few lines covering what you settled together.
- **A project:** in sections, each scaled to its complexity (a few sentences if simple, up to 200 to 300 words if not), asking after each whether it looks right. Cover the intent and the why, goals, non-goals and anti-goals, constraints, the approaches and the one they picked, architecture, data flow, error handling and testing.

Design for isolation and clarity:

- Break the system into units with one clear purpose each, that communicate through well-defined interfaces and can be understood and tested on their own. If you cannot say what a unit does, how to use it and what it depends on, its boundaries need work.
- In an existing codebase, follow its patterns. Where its problems affect this work (a file grown too large, tangled responsibilities), include targeted improvements in the design. Do not propose unrelated refactoring.
- YAGNI: remove features nobody asked for from every design.

If the work grows mid-conversation, stop, say so, and step up a size.

## After the design

Once the user has approved the design, brainstorming is done. Invoke `mzyx-skills:spec` and pass forward the approved design, the constraints you surfaced, the calls you made yourself and any open questions. `/spec` writes and reviews the spec document and runs the approval gate.

## Red flags

| Thought | Reality |
|---------|---------|
| "This is too simple to need a design" | If it is all in the request, do it. If you are guessing, it is not simple. |
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they could not reject. |
| "I've answered their questions, so I'll write it up" | Lay out the approaches first, in a message of their own. |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A design you have not shown is not approved. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |

## Visual Companion

For mockups, diagrams and visual comparisons, use `mzyx-skills:visual-companion`. It owns the browser-or-terminal test per question and running the server. It is on by default: when a question is visual, load the skill and show the screen. Never ask permission first.
