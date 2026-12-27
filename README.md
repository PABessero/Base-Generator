# OneBlock Base Planner

Design a base for the **Project OneBlock** modpack (0.1.7, Minecraft 1.21.1) in your browser, then build it in the game with Create's Schematicannon.

**[Open the planner](https://pabessero.github.io/Base-Generator/)**

This is a fork of [Base-Generator](https://github.com/DruidicData/Base-Generator), the GTNH Base Planner by [DruidicData](https://github.com/DruidicData), changed for Project OneBlock. What is different is in the [changelog](CHANGELOG.md).

- Pick a size, a room count and a layout style. The planner lays out connected rooms, corridors and stairs.
- Choose any of about 21,700 blocks from the pack, or start from one of 23 themes.
- It simulates lighting and checks that no floor is dark enough for mobs and that every room can be reached.
- Set the OneBlock tier you've unlocked, and it marks the blocks you can't make yet.
- Download a file for Create's Schematic Table.

## Quick start

1. [Open the planner](https://pabessero.github.io/Base-Generator/). To run it on your own computer instead: `npm run serve` (Node 20 or newer, nothing to install), then open http://localhost:8765/.
2. **Pick a layout**: a style, a footprint and a room count. Or press **Randomize** for a base that's already checked.
3. **Add floors** if you want more than one storey, a basement or overhangs.
4. **Choose blocks**: a theme, then change any part you like.
5. **Check it** in the Layers, 3D and Free views. Dark spots are marked; turn on **Add floor lights at any dark spots** to fix them.
6. **Placement and export**: enter where the north-west corner goes in your world, pick a **Facing**, and press **Download for Create**.

**Copy share link** gives you one link that holds the whole plan. Your current plan is also saved in the browser between visits.

**Every option, explained:** [GUIDE.md](GUIDE.md) · **Colours, palettes and gradients:** [COLOURS.md](COLOURS.md) · **What's new:** [CHANGELOG.md](CHANGELOG.md)

## Putting it in your world

**With Create (in the pack)**
1. Put the `.nbt` file in the `schematics` folder of your instance.
2. At a Schematic Table, choose the file and write it to an Empty Schematic.
3. Hold the schematic and place it, so its north-west corner sits on the coordinates you entered under **Placement**. With a basement, the file's bottom is lower than the main floor; the planner tells you its Y.
4. Put the schematic in a Schematicannon, with gunpowder and chests of blocks beside it. A book in its checklist slot becomes a Material Checklist of what it needs. In creative, you can print it at once.

A server takes files up to 256 KB with the pack's settings, and the planner says so when a file is bigger. For a bigger base, use fewer or smaller floors, or raise `maxTotalSchematicSize` in `create-server.toml`. The file already turns the build if you choose a **Facing**.

**Slopes and glowing blocks** are FramedBlocks pieces that look like the block you chose. The file holds both the piece and its look.
- By hand: cut the piece on the Framing Saw, place it, and right-click it with the block it should look like. For a glowing block, right-click it with glowstone dust as well.

**With WorldEdit** (not in the pack; add it yourself): put the `.schem` file in `config/worldedit/schematics/`, stand where the north-west corner of the main floor goes, and run `//schem load <name>`, then `//paste`. The main floor replaces the block under your feet.

**It floats.** On a OneBlock world there is nothing below. Sand, gravel and concrete powder fall into the void unless something holds them up, and the planner warns you when a plan uses them.

## For developers

| Path | What it is |
|---|---|
| `docs/` | The planner: plain HTML and JavaScript modules, no build step |
| `docs/js/app.js`, `ui.js` | Controls, block picker, saving and sharing |
| `docs/js/pipeline.js` | From settings to a finished build |
| `docs/js/layout.js`, `plans.js`, `floors.js` | Floor plans and floor designs |
| `docs/js/wheel.js` | The tier wheel, a platform instead of a building |
| `docs/js/build.js` | Turns a plan into blocks: stairs, slopes, pillars, lighting |
| `docs/js/shapes.js`, `framed.js` | The sloped shapes, and the FramedBlocks piece for each |
| `docs/js/schematic.js` | The exports: `.nbt`, `.schem` and setblock commands |
| `docs/js/themes.js`, `colour.js` | Themes; colour finder, gradients and palettes |
| `docs/blocks.json`, `textures.png`, `multiblocks.json` | Block list, textures and multiblock sizes (generated) |
| `docs/*.html` but `index.html` | The guide, colour how-to, changelog and credits (generated from the `.md` files) |
| `tools/` | The scripts that make the generated files; `tools/blockdump/` is a small mod that reads block data in the game |
| `data/` | What the scripts read: blocks as the game describes them, the pack's recipes and OneBlock drops, and hand-written tier rules |
| `tests/` | The tests. [CHECKS.md](CHECKS.md) describes each one |

```bash
npm ci            # once, for the tests and tools
npm test          # all tests
npm run stamp     # after changing docs/js or docs/index.html
npm run docs      # after changing a .md file that has a page
npm run ratchet   # quality figures over a fixed set of random bases, which may not get worse
```

### For a new version of the pack

1. **Blocks:** run the mod in [tools/blockdump](tools/blockdump/README.md) with the pack's mods. It writes every block's states, light and shape.
2. **Recipes:** in the game, run `/mcc_export` (a script the pack has), then `node tools/import_recipes.mjs INSTANCE_DIR`.
3. **Block list:** `node tools/build_catalog.mjs INSTANCE_DIR/mods CLIENT_JAR`, which also works out the tiers and rewrites the texture credits below.
4. **Multiblocks:** `node tools/multiblocks.mjs INSTANCE_DIR/mods`.

### How the tiers are worked out

`tools/tiers.mjs` finds the earliest OneBlock tier at which each block can be had: from the drops of each tier (`config/projectoneblock/tiers`), then through the pack's recipes, where a recipe needs all its ingredients and its machine. `data/tier-overrides.json` holds what recipes don't say, such as mob drops. It is the earliest possible tier: it doesn't count quantities, power or quests. `node tools/tiers.mjs --why minecraft:beacon` shows the chain behind a block. About one block in ten has no way the script could find; those are marked *No recipe found*.

## Licence

The planner's code is under the [MIT licence](LICENSE), © DruidicData. It doesn't cover the block textures in `docs/textures.png`, which belong to Mojang Studios and to each mod's authors (see Textures below), or ArchitectureCraft's shape models, which keep their own MIT licence.

Not affiliated with the makers of Project OneBlock, GT New Horizons or Mojang.

## Credits

The planner is the work of [DruidicData](https://github.com/DruidicData/Base-Generator).

The sloped shapes were first drawn from the shape models of [ArchitectureCraft](https://github.com/GTNewHorizons/ArchitectureCraft) by gcewing (MIT licence, © 2016 gcewing). The licence text is in `docs/js/acmodels.js`.

### Textures

**We don't own the block textures.** The previews and the block picker show textures taken from the mods in the pack. They belong to Mojang Studios and to the authors of each mod below, and are used here only to show blocks as they look in game. Some of these mods don't allow their textures to be passed on: check their licences before you put a copy of the planner online for others.

<!-- texture-credits -->
- **Chipped** by Alex Nijjar, Grimbop, Kekie6, ThatGravyBoat (6160 textures), Terrarium License: [curseforge.com/minecraft/mc-mods/chipped](https://www.curseforge.com/minecraft/mc-mods/chipped)
- **Chisel Reborn** (1387 textures), GPLv2: `chisel-neoforge-2.0.1+mc1.21.1.jar`
- **Productive Trees** by LobsterJonn (1083 textures), All Rights Reserved: `productivetrees-1.21.1-1.1.1.jar`
- **Rechiseled** by SuperMartijn642 (653 textures), All rights reserved: [curseforge.com/minecraft/mc-mods/rechiseled](https://www.curseforge.com/minecraft/mc-mods/rechiseled)
- **Create: Chipped** by Tyler, MCreator (595 textures), Not specified: [mcreator.net](https://mcreator.net)
- **XTones Reworked** by TobsenD (545 textures), MIT: `xtonesreworked-1.1.1-1.21.1.jar`
- **Minecraft** by Mojang Studios (462 textures): [minecraft.net](https://www.minecraft.net/), used under the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and [usage guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- **Excessive Utilities** by aaronhowser1 (342 textures), LGPL-3.0-only: `excessive-utilities-1.21.1-1.12.0-build.77.jar`
- **Chisel** by zSemper, Chisel Developer (338 textures), MIT License: `chisel_chipped_integration-v1.3.9-1.21.1.jar`
- **Silent's Gems** by SilentChaos512 (324 textures), MIT: [github.com/SilentChaos512/SilentGems/blob/1.21.x/README.md](https://github.com/SilentChaos512/SilentGems/blob/1.21.x/README.md)
- **Dyenamics and Friends** by LobsterJonn (270 textures), All Rights Reserved: `dyenamicsandfriends-1.21.1-2.2.2.jar`
- **Railcraft Reborn** by Sm0keySa1m0n, Edivad99 (265 textures), https://github.com/railcraft-reborn/railcraft/blob/1.21.x/LICENSE.md: `railcraft-reborn-1.21.1-1.2.18.jar`
- **Create** by simibubi (215 textures), Read attached LICENSE.md: [curseforge.com/minecraft/mc-mods/create](https://www.curseforge.com/minecraft/mc-mods/create)
- **Productive Bees** by LobsterJonn (153 textures), All Rights Reserved: `productivebees-1.21.1-13.14.0.jar`
- **Neo Vitae** by WayofTime, Saereth (153 textures), MIT: [github.com/breakinblocks/NeoVitae](https://github.com/breakinblocks/NeoVitae)
- **Malum** by Sammy Semicolon (152 textures), All Rights Reserved: `malum-1.21.1-1.8.2.jar`
- **Immersive Engineering** by BluSunrize and Damien A.W. Hazard (146 textures), Blu's License of Common Sense: [minecraft.curseforge.com/projects/immersive-engineering](https://minecraft.curseforge.com/projects/immersive-engineering/)
- **Dyenamics** by LobsterJonn, Hekera, Reda, Cait (145 textures), All Rights Reserved: `dyenamics-1.21.1-3.5.0.jar`
- **Modern Industrialization** by Azerococo,Technici4n (131 textures), MIT: [github.com/AztechMC/Modern-Industrialization](https://github.com/AztechMC/Modern-Industrialization)
- **Productive Farming** by LobsterJonn (122 textures), All Rights Reserved: `productivefarming-1.21.1-0.5.3.jar`
- **AllTheOres** by thevortex, whatthedrunk, Satherov (121 textures), All Rights Reserved: `alltheores-3.2.0_neoforge_1.21.1.jar`
- **Connected Glass** by SuperMartijn642 (119 textures), All rights reserved: [curseforge.com/minecraft/mc-mods/connected-glass](https://www.curseforge.com/minecraft/mc-mods/connected-glass)
- **Mekanism** by Aidancbrady, Thommy101, Thiakil, pupnewfster, dizzyd (101 textures), MIT: [aidancbrady.com/mekanism](https://aidancbrady.com/mekanism/)
- **Environmental Core** by ValkyrieofNight (99 textures), All Rights Reserved: [envirocore.valkyrieofnight.com](http://envirocore.valkyrieofnight.com)
- **AE2 Lightning Tech** by MOAKIEE,CystrySU,gjmhmm8,_leng,TedXenon,MHanHanBing (90 textures), GNU LGPL 3.0: [github.com/AE2-Lightning-Tech-Reborn/AE2-Lightning-Tech-Reborn](https://github.com/AE2-Lightning-Tech-Reborn/AE2-Lightning-Tech-Reborn)
- **Industrial Foregoing** by Buuz135 (87 textures), MIT: `industrialforegoing-1.21-3.6.40.jar`
- **Extreme Reactors** by ZeroNoRyouki (86 textures), MIT: `ExtremeReactors2-1.21.1-2.4.28.jar`
- **Oritech** by Me! - Rearth (79 textures), CC0-1.0: `oritech-neoforge-1.21.1-1.2.14.jar`
- **Productive Metalworks** by LobsterJonn (75 textures), All Rights Reserved: `productivemetalworks-1.21.1-1.15.1.jar`
- **Actually Additions** by Ellpeck (72 textures), MIT: [github.com/Ellpeck/ActuallyAdditions](https://github.com/Ellpeck/ActuallyAdditions)
- **Handcrafted** by Alex Nijjar, Kekie6 (68 textures), Terrarium Licence: [modrinth.com/mod/handcrafted](https://modrinth.com/mod/handcrafted)
- **Simply Light** by Flanks255 (65 textures), MIT: `simplylight-1.5.3+1.21.1-b4.jar`
- **XyCraft World** by Soaryn (64 textures), All rights reserved: `xycraft_world-0.7.53.jar`
- **Ars Nouveau** by Bailey Hollingsworth (60 textures), GNU GENERAL PUBLIC LICENSE: `ars_nouveau-1.21.1-5.14.0.jar`
- **GeOre** by ShyNieke, Mrbysco (58 textures), MIT: [curseforge.com/minecraft/mc-mods/geore](https://www.curseforge.com/minecraft/mc-mods/geore)
- **Macaw's Paths and Pavings** by Sketch Macaw & Peachy Macaw (57 textures), MIT: [curseforge.com/minecraft/mc-mods/macaws-paths-and-pavings](https://www.curseforge.com/minecraft/mc-mods/macaws-paths-and-pavings)
- **Forbidden Arcanus** (54 textures), All Rights Reserved: `forbidden_arcanus-1.21.1-2.6.2.jar`
- **Applied Energistics 2** by Team AppliedEnergistics (52 textures), See GitHub repository for details: [appliedenergistics.org](https://appliedenergistics.org)
- **Ender IO** by CrazyPants, tterrag, HenryLoenwind, MatthiasM, CyanideX, EpicSquid, Rover656, HypherionSA, liliandev, Ferri_Arnus, dphaldes (50 textures), CC0: [enderio.com](https://enderio.com/)
- **SecurityCraft** by Geforce, bl4ckscor3, Redstone_Dubstep, and ChainmailPickaxe (50 textures), MIT https://github.com/Geforce132/SecurityCraft/blob/master/LICENSE: [discord.gg/U8DvBAW](https://discord.gg/U8DvBAW)
- **Just Dire Things** by Direwolf20 (50 textures), MIT: `justdirethings-1.5.7.jar`
- **Mystical Agriculture** by BlakeBr0 (49 textures), MIT: [blakesmods.com/mystical-agriculture](https://blakesmods.com/mystical-agriculture)
- **Supplementaries** by MehVahdJukaar, Plantkillable (47 textures), Supplementaries Team License v.1.5: `supplementaries-neoforge-1.21.1-3.6.7.jar`
- **Farmer's Delight** by vectorwing (47 textures), MIT License: [github.com/vectorwing/FarmersDelight](https://github.com/vectorwing/FarmersDelight)
- **Powah** by owmii,Technici4n,shartte (46 textures), LGPLv3: [curseforge.com/minecraft/mc-mods/powah-rearchitected](https://www.curseforge.com/minecraft/mc-mods/powah-rearchitected)
- **Project OneBlock: Core** (46 textures), All Rights Reserved: `projectoneblock-0.1.7.jar`
- **Create Bits 'n' Bobs** by Cake, Kipti, NormalGuy, Astral, Spydnel (40 textures), MIT: `bits_n_bobs-2.3.5.jar`
- **Silent Gear** by SilentChaos512 (39 textures), MIT: [github.com/SilentChaos512/Silent-Gear/blob/1.21.x/README.md](https://github.com/SilentChaos512/Silent-Gear/blob/1.21.x/README.md)
- **ForceCraft** by Mrbysco (38 textures), GNU GPL v3: [curseforge.com/minecraft/mc-mods/forcecraft](https://www.curseforge.com/minecraft/mc-mods/forcecraft)
- **Macaw's Lights and Lamps** by Sketch Macaw & Peachy Macaw (36 textures), All Rights Reserved: [curseforge.com/minecraft/mc-mods/macaws-lights-and-lamps](https://www.curseforge.com/minecraft/mc-mods/macaws-lights-and-lamps)
- **Macaw's Windows** by Sketch Macaw & Peachy Macaw (33 textures), All Rights Reserved: [curseforge.com/minecraft/mc-mods/macaws-windows](https://www.curseforge.com/minecraft/mc-mods/macaws-windows)
- **Apothic Enchanting** by Shadows_of_Fire (33 textures), MIT License: `ApothicEnchanting-1.21.1-1.6.4.jar`
- **Generator Galore** by LobsterJonn (33 textures), All Rights Reserved: `generatorgalore-1.21.1-1.7.0.jar`
- **XyCraft Override** by Soaryn (31 textures), All rights reserved: `xycraft_override-0.7.53.jar`
- **Functional Storage** by Buuz135, Rid (31 textures), MIT: `functionalstorage-1.21.1-1.5.8.jar`
- **PneumaticCraft: Repressurized** by desht, MineMaarten (27 textures), GNU GPLv3: [minecraft.curseforge.com/projects/pneumaticcraft-repressurized](https://minecraft.curseforge.com/projects/pneumaticcraft-repressurized)
- **IntegratedDynamics** by rubensworks (aka kroeser) (27 textures), MIT: [curseforge.com/minecraft/mc-mods/integrated-dynamics](https://www.curseforge.com/minecraft/mc-mods/integrated-dynamics)
- **Occultism** by Kli Kli (27 textures), MIT: [curseforge.com/minecraft/mc-mods/occultism](https://www.curseforge.com/minecraft/mc-mods/occultism)
- **Iron Furnaces** by Qelifern (pizzaatime), XenoMustache (26 textures), Apache License Version 2.0: `ironfurnaces-neoforge-1.21.1-4.3.2.jar`
- **Animus: NeoVitae** by TeamDman, Saereth (26 textures), MIT: [github.com/TeamDman/Animus](https://github.com/TeamDman/Animus)
- **ExtendedAE** by GlodBlock (25 textures), LGPL-3.0: [github.com/GlodBlock/ExtendedAE](https://github.com/GlodBlock/ExtendedAE)
- **Glassential-renewed** by Big_Energy (25 textures), MIT: [curseforge.com/minecraft/mc-mods/glassential-renewed](https://www.curseforge.com/minecraft/mc-mods/glassential-renewed)
- **Expanded AE** by Kolja (24 textures), GNU Lesser General Public License v3.0: `expandedae-2.1.4.jar`
- **Create: New Age** by Antarctic Gardens (21 textures), BSD-3-Clause: [antarcticgardens.org](https://antarcticgardens.org/)
- **Mama's Happy Hallows** by MamaIles (21 textures), All Rights Reserved: `happyhallows-1.21.1-5.jar`
- **Sophisticated Storage** by P3pp3rF1y, Ridanisaurus (19 textures), All Rights Reserved: [curseforge.com/minecraft/mc-mods/sophisticated-storage](https://www.curseforge.com/minecraft/mc-mods/sophisticated-storage)
- **RFToolsBuilder** by McJty (19 textures), MIT License https://github.com/McJtyMods/RFToolsBuilder/blob/1.21_neo/LICENCE: [github.com/McJtyMods/RFToolsBuilder](http://github.com/McJtyMods/RFToolsBuilder/)
- **XyCraft Machines** by Soaryn (19 textures), All rights reserved: `xycraft_machines-0.7.53.jar`
- **Draconic Evolution** by brandon3055 (19 textures), CoFH \: `Draconic-Evolution-1.21.1-3.1.4.633.jar`
- **Extended Crafting** by BlakeBr0 (18 textures), MIT: [blakesmods.com/extended-crafting](https://blakesmods.com/extended-crafting)
- **Mystian Apiary** by XeramGaming (18 textures), MIT: `mystianapiary-neoforge-1.11.jar`
- **PackagedAuto** by TheLMiffy1111 (17 textures), MIT: [curseforge.com/minecraft/mc-mods/packagedauto](https://www.curseforge.com/minecraft/mc-mods/packagedauto)
- **Luminax** by Satherov (16 textures), LGPLv3: `luminax-1.3.1_neoforge_1.21.1.jar`
- **Cooking for Blockheads** by BlayTheNinth (16 textures), All Rights Reserved: [mods.twelveiterations.com/minecraft/cookingforblockheads](https://mods.twelveiterations.com/minecraft/cookingforblockheads)
- **Mekanism: Generators** by Aidancbrady, Thommy101, Thiakil, pupnewfster, dizzyd (16 textures), MIT: [aidancbrady.com/mekanism](https://aidancbrady.com/mekanism/)
- **ElevatorMod** by VsnGamer (16 textures), MIT: [github.com/VsnGamer/ElevatorMod](https://github.com/VsnGamer/ElevatorMod)
- **Little Big Redstone** by Swedz (16 textures), MIT: [github.com/Swedz/Little-Big-Redstone](https://github.com/Swedz/Little-Big-Redstone)
- **MEGA Cells** by 90 (15 textures), LGPLv3.0: [github.com/62832/MEGACells](https://github.com/62832/MEGACells)
- **Mystical Agradditions** by BlakeBr0 (15 textures), MIT: [blakesmods.com/mystical-agradditions](https://blakesmods.com/mystical-agradditions)
- **Compressed Water Wheels** by Blucanillo (15 textures), MIT: `compressed_water_wheels-neoforge-1.21.1-1.1.0.jar`
- **Ars Additions** by Jarva (14 textures), LGPLv3: `ars_additions-1.21.1-21.3.0.jar`
- **Create: Connected** by Lysine (14 textures), GNU Affero General Public License v3.0: [github.com/hlysine/create_connected](https://github.com/hlysine/create_connected)
- **Cobblegen Galore** by LobsterJonn (14 textures), All Rights Reserved: `cobblegengalore-1.21.1-0.2.9.jar`
- **Ars Elemental** by Alexthw (13 textures), GNU Lesser General Public License v3.0: [curseforge.com/minecraft/mc-mods/ars-elemental-elemental-spell-foci](https://www.curseforge.com/minecraft/mc-mods/ars-elemental-elemental-spell-foci)
- **Extended Industrialization** by Swedz (13 textures), MIT: [github.com/Swedz/Extended-Industrialization](https://github.com/Swedz/Extended-Industrialization)
- **Advanced AE** by Pedroksl (13 textures), LGPL-3.0: [github.com/pedroksl/AdvancedAE](https://github.com/pedroksl/AdvancedAE)
- **StevesCarts2** by VSWE, CreeperHost (13 textures), All Rights Reserved: `stevescarts-1.21-1.2.18-neoforge.jar`
- **Iron's Spells 'n Spellbooks** by Iron431, Lab3 (13 textures), All Rights Reserved: [curseforge.com/minecraft/mc-mods/irons-spells-n-spellbooks](https://www.curseforge.com/minecraft/mc-mods/irons-spells-n-spellbooks)
- **Not Enough Patterns** by Rylex (12 textures), All Rights Reserved: `nep-1.21.1-0.8.2.jar`
- **Utilitarian** by LobsterJonn (11 textures), All Rights Reserved: `utilitarian-1.21.1-0.20.0.jar`
- **RFToolsUtility** by McJty (11 textures), MIT License https://github.com/McJtyMods/RFToolsUtility/blob/1.16/LICENCE: [github.com/McJtyMods/RFToolsUtility](http://github.com/McJtyMods/RFToolsUtility/)
- **Super Factory Manager (SFM)** by TeamDman (10 textures), Mozilla Public License Version 2.0: `Super Factory Manager (SFM)-MC1.21.1-4.34.0.jar`
- **Mob Grinding Utils** by vadis365, flanks255 (8 textures), All rights reserved: `mob_grinding_utils-1.1.10+mc1.21.1.jar`
- **Mekanism: Additions** by Aidancbrady, Thommy101, Thiakil, pupnewfster, dizzyd (8 textures), MIT: [aidancbrady.com/mekanism](https://aidancbrady.com/mekanism/)
- **Macaw's Fences and Walls** by Sketch Macaw & Peachy Macaw (7 textures), MIT: [curseforge.com/minecraft/mc-mods/macaws-fences-and-walls](https://www.curseforge.com/minecraft/mc-mods/macaws-fences-and-walls)
- **Mystical Automation** by BlakeBr0 (7 textures), MIT: [blakesmods.com/mystical-automation](https://blakesmods.com/mystical-automation)
- **Flux Networks** by Sonar Sonic, BloCamLimb (7 textures), MIT: [curseforge.com/minecraft/mc-mods/flux-networks](https://www.curseforge.com/minecraft/mc-mods/flux-networks)
- **AllTheCompressed** by Pdiddy973 (6 textures), MIT: `allthecompressed-1.21.1-4.4.0.jar`
- **Growth Accelerator Tiers** by Satherov (6 textures), LGPL3.0: `growthacceleratortiers-2.0.1+1.21.1.jar`
- **RFToolsBase** by McJty (6 textures), MIT License https://github.com/McJtyMods/RFToolsBase/blob/1.16/LICENCE: [github.com/McJtyMods/RFToolsBase](http://github.com/McJtyMods/RFToolsBase/)
- **Create: Enchantment Industry** by DragonsPlus (6 textures), LGPL-3.0-or-later: [github.com/DragonsPlusMinecraft/CreateEnchantmentIndustry](https://github.com/DragonsPlusMinecraft/CreateEnchantmentIndustry)
- **Create Crafts & Additions** by MRH0 (6 textures), MIT: [github.com/mrh0/createaddition](https://github.com/mrh0/createaddition)
- **Macaw's Roofs** by Sketch Macaw & Sketch Peachy (5 textures), All Rights Reserved: [curseforge.com/minecraft/mc-mods/macaws-roofs](https://www.curseforge.com/minecraft/mc-mods/macaws-roofs)
- **Hostile Neural Networks** by Shadows_of_Fire (5 textures), MIT License: `HostileNeuralNetworks-1.21.1-6.6.0.jar`
- **FTB Quests** by FTB Team (5 textures), All Rights Reserved: `ftb-quests-neoforge-2101.1.39.jar`
- **AllTheTweaks** by thevortex, whatthedrunk (4 textures), All Rights Reserved: `allthetweaks-1.21.1-2.12.1.jar`
- **Compact Machines** by Davenonymous, RobotGryphon (4 textures), MIT: [compactmods.dev](https://compactmods.dev)
- **XNet** by McJty (4 textures), MIT License https://github.com/McJtyMods/XNet/blob/1.21_neo/LICENCE: [github.com/McJtyMods/XNet](http://github.com/McJtyMods/XNet/)
- **Bibliocraft Legacy** by IchHabeHunger54, Minecraftschurli (3 textures), MIT: [curseforge.com/minecraft/mc-mods/bibliocraft-legacy](https://www.curseforge.com/minecraft/mc-mods/bibliocraft-legacy)
- **Crystalix** by Satherov (3 textures), LGPLv3: `crystalix-3.0.3.jar`
- **Modern Dynamics** by Technici4n (2 textures), LGPLv3: [curseforge.com/minecraft/mc-mods/modern-dynamics](https://www.curseforge.com/minecraft/mc-mods/modern-dynamics)
- **AppliedFlux** by GlodBlock (2 textures), LGPL-3.0: [github.com/GlodBlock/ExtendedAE](https://github.com/GlodBlock/ExtendedAE)
- **Pickle Tweaks** by BlakeBr0 (2 textures), MIT: [blakesmods.com/pickle-tweaks](https://blakesmods.com/pickle-tweaks)
- **Lootr** by Noobanidus (2 textures), https://github.com/noobanidus/Lootr/blob/1.16/LICENSE: [minecraft.curseforge.com/projects/lootr](https://minecraft.curseforge.com/projects/lootr)
- **More Red** by Commoble (2 textures), MIT License: [curseforge.com/minecraft/mc-mods/more-red](https://www.curseforge.com/minecraft/mc-mods/more-red)
- **Mama's Herbs and Harvest** (2 textures), All Rights Reserved: `herbsandharvest-1.21.1-26.jar`
- **Ars Controle** by Qther (2 textures), LGPLv3: `ars_controle-1.21.1-1.6.16.jar`
- **Ars Ocultas** by mystchonky (2 textures), GNU Lesser General Public License v3.0: `ars_ocultas-1.21.1-2.6.2.jar`
- **Charging Gadgets** by Direwolf20, ErrorMikey (2 textures), MIT (https://github.com/Direwolf20-MC/ChargingGadgets/blob/master/LICENSE.md): [github.com/Direwolf20-MC/ChargingGadgets](https://github.com/Direwolf20-MC/ChargingGadgets)
- **UsefulSlime** by MincraftEinstein (2 textures), Custom license: [curseforge.com/minecraft/mc-mods/useful-slime](http://curseforge.com/minecraft/mc-mods/useful-slime)
- **Moonlight Lib** by MehVahdJukaar (2 textures), Supplementaries Team License v.1.6: `moonlight-1.21.1-3.9.2-neoforge.jar`
- **Apotheosis** by Shadows_of_Fire (2 textures), MIT License (code) / All Rights Reserved (assets): [curseforge.com/minecraft/mc-mods/apotheosis](https://www.curseforge.com/minecraft/mc-mods/apotheosis)
- **Building Gadgets 2** by Direwolf20 (2 textures), MIT (https://github.com/Direwolf20-MC/BuildingGadgets2/blob/main/LICENSE): [github.com/Direwolf20-MC/BuildingGadgets2](https://github.com/Direwolf20-MC/BuildingGadgets2)
- **Modular Routers** by Des Herriott (2 textures), MIT: [minecraft.curseforge.com/projects/modular-routers](https://minecraft.curseforge.com/projects/modular-routers)
- **IntegratedTerminals** by rubensworks (aka kroeser) (1 texture), MIT: [curseforge.com/minecraft/mc-mods/integrated-terminals](https://www.curseforge.com/minecraft/mc-mods/integrated-terminals)
- **Iron's Lib** (1 texture), All Rights Reserved: `irons_lib-1.21.1-2.4.0.jar`
- **Click Machine** by Shadows_of_Fire (1 texture), MIT License: `ClickMachine-1.21.1-9.0.1.jar`
- **Ars Énergistique** by 90, dkmk100 (1 texture), LGPLv3.0: [github.com/62832/ArsEnergique](https://github.com/62832/ArsEnergique)
- **Environmental Tech** by ValkyrieofNight (1 texture), All Rights Reserved: [example.com](http://example.com/)
- **Iron's Gems 'n Jewelry** by Iron431 (1 texture), All Rights Reserved: `irons_jewelry-1.21.1-2.0.2.jar`
- **Soul Shards** by CreeperHost, tehnut (1 texture), All Rights Reserved: `soulshards-1.21-1.3.15-neoforge.jar`
- **Reliquary Reincarnations** by P3pp3rF1y (1 texture), All Rights Reserved: [curseforge.com/minecraft/mc-mods/reliquary-reincarnations](https://www.curseforge.com/minecraft/mc-mods/reliquary-reincarnations)
- **LogisticsNetworks** by AlmanX21 (1 texture), All Rights Reserved: `logisticsnetworks-1.21.1-1.18.1.jar`
- **Silent Gear Metalworks** by LobsterJonn (1 texture), All Rights Reserved: `sgearmetalworks-1.21.1-1.5.0.jar`
<!-- /texture-credits -->
