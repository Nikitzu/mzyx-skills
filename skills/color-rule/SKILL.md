---
name: color-rule
description: "Design skill for colour: derive a whole palette from one main colour with the golden ratio. Gives the accent, the light complementary tint and the dark contrast from the main colour's hue, saturation and brightness. Use when choosing, building or checking a palette, or when asked for colours that go with a given colour."
when_to_use: "palette, colour rule, color rule, derive colours, accent colour, matching colours, golden ratio colours, which colours go with"
metadata:
  version: "1.0.0"
---

# Colour rule

Every number comes from the golden ratio (1.618). Start from one main colour and derive the other three from it. Work in HSB: hue in degrees, saturation and brightness in percent.

## The four colours

1. **Main.** The colour you start from. Note its hue, saturation and brightness.
2. **Accent.** Rotate the main hue by 137.5 degrees. Keep saturation and brightness.
   - 360 / 1.618 = 222.5
   - 360 - 222.5 = 137.5
   - accent hue = main hue - 137.5 (wrap around 360)
3. **Complementary.** The main hue with saturation reduced by 61.8% (multiplied by 0.382) and the brightness raised, a light tint of the main colour.
4. **Contrast.** The main hue and saturation with brightness multiplied by 0.382, a dark shade of the main colour.

## Worked example

| Role | Colour | How |
|---|---|---|
| Main | `#00B2A9` | hue 177 degrees |
| Accent | `#F29F00` | 177 - 137.5 = 39.5 degrees |
| Complementary | `#80CFCB` | saturation minus 61.8%, brightness 81 |
| Contrast | `#004541` | brightness 70 x 0.382 = 27 |

## Applying it

- Convert the main colour to HSB, apply the steps, convert back to hex.
- Check text contrast on the final colours (4.5:1 for body text) and adjust brightness only, never the hue, if a pair fails.
