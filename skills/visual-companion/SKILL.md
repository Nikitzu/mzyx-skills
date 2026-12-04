---
name: visual-companion
description: "Shows mockups, wireframes, layout comparisons and architecture diagrams to the user in a local browser page while a design is discussed. Use whenever a question would be understood better by seeing it than reading it, in brainstorming, spec, design or UI review work. Not for text-only choices or tradeoff lists."
when_to_use: "show me, mock it up, let me see it, which layout, compare these designs, draw the architecture, wireframe, visual options, open it in the browser"
---

# Visual Companion

A local page the user opens in a browser. You write HTML into a watched folder, the newest file is shown, and the user's clicks come back as events. It is a tool, not a mode: once it is running, decide per question whether the browser or the terminal fits.

## Consent: ask once per session

- **Already accepted in this session** (including anything a compaction summary records): do not offer again. Start the server, or reuse the running one, and show the screen.
- **Declined in this session:** do not offer again unless the user asks for visuals.
- **Not asked yet:** offer once, as its own message with nothing else in it, and wait for the answer:
  > "Some of what we're working on might be easier to explain if I can show it to you in a web browser. I can put together mockups, diagrams, comparisons, and other visuals as we go. This feature is still new and can be token-intensive. Want to try it? (Requires opening a local URL)"

## Browser or terminal

The test: **would the user understand this better by seeing it than reading it?**

- **Browser:** mockups, wireframes, layout comparisons, architecture diagrams, side-by-side visual designs.
- **Terminal:** requirements, conceptual A/B/C choices, tradeoff lists, scope decisions.

A question about a UI topic is not automatically a visual question.

## Running it

Read `guide.md` in this skill's directory before the first screen. It covers starting the server (`scripts/start-server.sh --project-dir <project root>`), the write-and-wait loop, the frame template's CSS classes, reading `$STATE_DIR/events`, and stopping the server. Script paths in it are relative to this skill's directory.

## Common mistakes

| Mistake | Fix |
|---|---|
| Re-offering after the user already said yes | Check the session for an earlier yes and just start it |
| Sending every question to the browser | Use it only where seeing beats reading |
| Reusing a file name | Write a new file per screen; the newest is shown |
| Forgetting the URL | Repeat the URL every time a new screen is up |
