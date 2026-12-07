---
name: design-language
description: "The house design language for the user's sites and tools: the engineering sheet (paper, ink, drafting red for the person only), the one-hue colour rule with its golden-ratio derivation, the inset sheet rules, type and motion. Use when designing or building any of the user's own web surfaces, choosing or checking a palette, or deriving colours from a main colour. Not a replacement for design (direction for new products) or unslop (audit of AI-looking UI); use those alongside it."
when_to_use: "our design, house style, tools site, engineering sheet, palette, colour rule, derive colours, golden ratio colours, theme colours, dark theme, which red, tokens"
metadata:
  version: "1.0.0"
---

# Design language

The user's own sites and tools share one look: an engineering drawing sheet. It was set on the tools hub (`tools.mzyx.dev`) in December 2026. Use it for every surface the user builds for themselves unless they ask for something else. For a client or a new product with its own brand, run `design` for a direction instead and use only the colour rule below.

## The idea

The tools form a loop that runs on its own, and the person stands beside it, never inside it, breaking in with input. You cannot see a loop's faults from inside it. The design carries this one idea:

- **Drafting red marks the person and nothing else.** Where a person acts (approves, locks, decides, picks), the element is red. Nothing decorative is ever red. Errors are not red unless a person must act on them.
- **In figures, red lines stay outside the loop** and end at the outer edge of the part they touch. A red line never crosses the loop.
- **Each tool shows its own output** as its sample (a real recall, a real ledger), built from real data that names its source. Never invent hashes, dates or names.

## The colour rule

Every palette starts from **one main hue** and derives everything else from it. Mixed hues in the neutrals read as noise even when nobody can say why.

1. **Pick the main colour.** For the house style it is ink `#1E2A33`, hue 206 degrees.
2. **Neutrals share the main hue.** Paper, sunk surfaces, rules, body and muted text all use hue 206 with low saturation; only brightness steps change. Check with HSB: every neutral's hue is within a few degrees of the main hue.
3. **Golden-ratio derivation** (when a palette needs more than neutrals):
   - **Accent:** rotate the main hue by 137.5 degrees (360 minus 360 / 1.618). Ink at 206 gives about 343.
   - **Light tint:** main hue, saturation multiplied by 0.382, brightness raised.
   - **Dark contrast:** main hue, brightness multiplied by 0.382.
4. **A colour with a fixed meaning keeps its own hue.** Drafting red means the person, so it stays at about 4 degrees even though the derivation suggests 343. Derive everything else; never re-derive a meaning.
5. **Both themes come from the same hue.** Graphite (dark) is the same ramp at low brightness, with text and surfaces sharing hue 206. A warm text colour on a cool surface is the mistake to look for.
6. **Text contrast stays WCAG AA** (4.5:1 for body text) in both themes. Red as text is checked on both papers.

### House tokens

| Token | Light | Graphite | Use |
|---|---|---|---|
| paper | `#F0F3F5` | `#1F2224` | page |
| sunk | `#E4E8EB` | `#181A1C` | code blocks, sample headers |
| rule | `#C0C7CC` | `#393D40` | hairlines |
| muted | `#5B6770` | `#84898C` | captions, meta |
| body | `#39454F` | `#B8BEC2` | running text |
| ink | `#1E2A33` | `#E1E5E8` | headings, figures, strong rules |
| red | `#C8362B` | `#E8664F` | the person, only |

Graphite follows the system preference on a first visit, and the choice is remembered.

## The sheet

- **No outer frame around the page.** It costs space for nothing.
- **Two ink rules make the sheet:** one under the top bar, one over the title block at the foot. Both are inset from the screen edge (24 px on desktop, 8 px on phones), and the content sits further inside them (48 px, 20 px), so each rule overhangs the content at both ends.
- **Section dividers inside the page are hairlines** that align with the content, not with the ink rules.
- **The title block** at the foot names the sheet, the theme and the site, in cells divided by hairlines.
- Tables are parts lists: ink rule under the header, hairlines between rows, a red "Where you come in" column only where a person acts.

## Type, code and motion

- **Archivo** for everything, set narrow (`font-stretch: 75%`, weight 700) for headings. **Fragment Mono** for code only, never for labels. Both self-hosted.
- No all-caps tracked labels, no middle-dot separators, no em or en dashes in copy, sentence case.
- **Every code block and command can be copied:** an icon button fixed at the end of the block, outside the scrolling area, copying the full text and confirming with a check mark.
- **Motion is complete at rest.** Figures draw in once (lines draw, boxes appear), a replay steps by button, key and scroll, and reduced motion or no JavaScript shows the final frame. One loop animation at most, only for something that genuinely runs on its own.
- SVG presentation attributes go in CSS (`marker-end`, `text-anchor`, `stroke-width`), not camelCase JSX props: some React runtimes (TanStack Redact) do not write them out.

## Checking a surface

1. Run `unslop` (installed at user level) for the audit of AI-looking signs.
2. Check the colour rule: list every colour in HSB and confirm one hue for the neutrals, the meaning-colours separate.
3. Check red: every red element marks a person acting. Search the styles for the red token and confirm each selector is a person element.
4. Screenshot light and Graphite, desktop and 390 px, and look at them. Nothing scrolls sideways.
