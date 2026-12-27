# Colours, palettes and gradients: quick how-to

Four tools in the **Blocks** section help you choose the blocks of your base:

| Tool | Use it to |
|---|---|
| **Colour finder** | find a block close to a colour you have in mind |
| **Palette generator** | recolour a whole theme from one colour |
| **Gradients** | blend a part of the build (walls, floors, ceilings, domes, spires) from one block to another |
| **My progress** | keep to blocks you can make at the OneBlock tier you've unlocked |

<img src="docs/img/howto/before.jpg" width="49%" alt="A base in the Deep bunker theme"> <img src="docs/img/howto/after.jpg" width="49%" alt="The same base after a blue complementary palette with a wall gradient">

*The same base before and after: the Deep bunker theme, then a blue complementary palette with a wall gradient.*

---

## 1. Find a block by colour

1. In **Blocks**, click any block (for example **Walls**).
2. Switch the picker to **By colour**.
3. Pick a colour, type a hex code, or click **Use the current block's colour**.
4. The closest blocks come first, each tagged with how close it is: *same colour*, *very close*, *close*, *near* or *far*.
5. Use the filter chips to narrow the list. **Full blocks**, **Building blocks** and **Same on all sides** are the most useful for walls and floors.
6. Click a block to use it.

<img src="docs/img/howto/finder.png" width="520" alt="The block picker searching by colour">

---

## 2. Make a palette for the whole theme

1. Choose a theme with **Change theme…**, then click **Palette generator…**.

   <img src="docs/img/howto/presets.png" width="300" alt="The theme with the Palette generator button">

2. Under **Start from**, pick a colour or type a hex code. You can also click **Use the walls' colour**, or **Start from a block…** to keep a block you like on the walls.
3. Choose a **Scheme**:

   | Scheme | What you get |
   |---|---|
   | **Shades** | one hue, lighter and darker |
   | **Analogous** | the hue and its neighbours |
   | **Complementary** | the opposite hue for the accents |
   | **Triad** | three hues spaced round the colour wheel |

   **Contrast** sets how far apart the parts are in lightness.
4. Check the blocks the generator chose:
   - **Untick** a part to keep the theme's own block for it.
   - **Click** a part to pick another block. It is marked *picked* and stays when you change other settings.
   - **Try other blocks** swaps in other blocks that are nearly as close to each colour.

   <img src="docs/img/howto/palette.png" width="520" alt="The palette generator">

5. Optionally, under **Gradients**, tick a part to blend it from its new block toward the accent.
6. Check the **Preview** (a two-storey wall with a doorway), then click **Apply to *(theme)***.

   <img src="docs/img/howto/palette-preview.png" width="520" alt="Gradient options and the preview">

Lights, light bars, glass, railings, trim and the ground keep the theme's blocks. The Blocks summary then shows, for example, *Deep bunker, new palette*. **Undo** (under Randomize) brings back the blocks you had before.

---

## 3. Add or fine-tune a gradient

1. In **Blocks**, pick a part under **Parts** and click **Add gradient…**. Walls, Floors and Ceilings always take one; Tower walls, Domes and Tower roofs show only when the plan has round rooms with that kind of roof.
2. **Blend between:** the start block is the part's current block. Click the start or end block to change it; the picker opens by colour. **+ Middle block** adds up to two blocks in between.
3. **Steps:** choose 2–16 steps. The planner fills them with the closest blocks and never uses a block twice. Click a step to choose its block yourself.
4. **Runs:** choose the direction, for example up each storey, up the whole build, one step per floor, out from the middle of each room, or west to east.
   For walls, **Over the whole outside** runs one gradient from the ground to the roof over the entire outside of the building, including the base, skirting, corner pillars and parapet, so it isn't broken up floor by floor.
5. **Blend:** choose one of three:
   - **Bands:** even stripes.
   - **Dither:** a fine, even mix of neighbouring steps.
   - **Noise:** a random mix, the same every time for the same seed.
6. Click **Apply**. To go back to a single block, open the gradient again and click **Remove gradient**.

<img src="docs/img/howto/gradient.png" width="520" alt="The gradient maker">

A gradient changes the plain blocks of its part. On walls and tower walls, the sloped shapes beside them (roof edges, chamfers, angled corners) take the gradient too, each the step for its own height, so the outside has no strips of the old colour. Stripes, light bars, trim and lights stay as they are, and mirrored plans stay mirrored.

---

## 4. Blocks for your progress

1. In **Blocks**, set **My progress** to the OneBlock tier you've unlocked, from T0 Beginnings to T15 Monolith.
2. Each theme now shows the tier its blocks need. Themes past yours are dotted, with their tier in red.

   <img src="docs/img/howto/progress.png" width="300" alt="My progress set to T1, with each theme's tier beside its name">

3. Choose a theme as usual. If some of its blocks are past your tier, **Adapt to my tier** appears below the themes. Click it to swap each of those blocks for the nearest in colour that you can make, of the same kind: stairs for stairs, glass for glass, a light for a light. The note under the themes lists every swap, and **Undo** puts them back.
4. In the block picker, blocks you can't make yet stay in the list, greyed out and tagged with the tier they need. You can still choose them. Hover over a block to see how it's made.

   <img src="docs/img/howto/picker-tiers.png" width="520" alt="The block picker with later blocks greyed out and tagged with their tier">

5. Searching by colour, the gradient maker and the palette generator have an **I can make it** filter, on by default, so they pick only blocks you can make.

With a progress set:
- **Randomize** picks only themes you can build. If none fits (at T0, say), it adapts the theme it picks.
- The results list any blocks in the build that are past your tier, and say when sloped and glowing blocks need a Framing Saw or glowstone dust you can't have yet.
- The materials list and its CSV show each block's tier.

Leave **My progress** at *Not set* to see every block as before.

### How the tiers are worked out
Each block's tier is the earliest one with a way to get it: dropped by a tier's OneBlock, or made from things you can have by then, in machines you can have by then, with the pack's own recipes. It is the earliest possible tier, because it doesn't count amounts, power or quests. Mob drops and what grows or weathers count too. About one block in ten has no way the planner could find; those say *No recipe found*. Hover over a block to see how it is made.

---

## Good to know
- Palettes and gradients are saved in projects and share links.
- **Randomize** picks a new theme and clears the gradients. Lock the theme (the padlock beside *Theme*) to keep both your blocks and your gradients.
- The generator remembers your last colour, scheme and choices the next time you open it.
- **My progress** is saved in projects and share links, so someone opening your link sees the tier you planned for.
- More detail: [GUIDE.md, section 4 Blocks and themes](GUIDE.md#4-blocks-and-themes).
