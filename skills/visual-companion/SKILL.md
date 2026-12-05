---
name: visual-companion
description: "Shows mockups, wireframes, layout comparisons and architecture diagrams to the user in a local browser page while a design is discussed. Use whenever a question would be understood better by seeing it than reading it, in brainstorming, spec, design or UI review work. Not for text-only choices or tradeoff lists."
when_to_use: "show me, mock it up, let me see it, which layout, compare these designs, draw the architecture, wireframe, visual options, open it in the browser"
---

# Visual Companion

A local page the user opens in a browser. You write HTML into a watched folder, the newest file is shown, and the user's clicks come back as events. It is a tool, not a mode: once it is running, decide per question whether the browser or the terminal fits.

## On by default

The user has turned this on, so never ask permission to use it.

- **A visual question comes up:** start the server, or reuse the running one, show the screen and give the URL.
- **The user says no to visuals in this session:** stop using it until they ask for it again.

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
| Asking permission before showing a visual | It is on by default: start it and show the screen |
| Sending every question to the browser | Use it only where seeing beats reading |
| Reusing a file name | Write a new file per screen; the newest is shown |
| Forgetting the URL | Repeat the URL every time a new screen is up |
