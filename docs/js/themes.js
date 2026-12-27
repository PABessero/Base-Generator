// The planner's themes (presets), its default settings, and the progress-tier helpers that go with them: no page,
// no browser, so the website, the tests and the tools share them; the block
// catalogue (pipeline.js catalogFrom) is passed in.
import { ROLES } from './build.js';
import { canMake, standIn } from './colour.js';
import { B, blockInfo } from './pipeline.js';

const CONCRETE = ['White', 'Orange', 'Magenta', 'Light Blue', 'Yellow', 'Lime', 'Pink', 'Gray', 'Light Gray', 'Cyan', 'Purple', 'Blue', 'Brown', 'Green', 'Red', 'Black'];

export function presets(cat) {
  const byLabel = (label, fallback) => {
    const r = cat.rows.find(x => x.label === label);
    return r ? B(r.id, r.meta) : fallback;
  };
  const all = themes(byLabel);
  // the blocks of a castle's gate parts, the same in every theme unless it names its own
  const gate = { portcullis: B('minecraft:iron_bars'), bridgeDeck: B('minecraft:spruce_planks'), bridgeFrame: B('minecraft:spruce_log'), chain: B('minecraft:chain') };
  for (const t of Object.values(all)) for (const [k, v] of Object.entries(gate)) if (!t[k]) t[k] = v;
  return all;
}
function themes(byLabel) {
  return {
    'White lab': {
      wall: B('minecraft:white_concrete'), base: B('minecraft:gray_concrete'), pillar: B('minecraft:gray_concrete'), skirting: B('minecraft:gray_concrete'),
      accent: B('minecraft:cyan_concrete'), frame: B('minecraft:black_concrete'), floor: B('minecraft:light_gray_concrete'),
      aisle: B('chisel:large_tile/white_concrete'), ceiling: B('chisel:tiles_medium/white_concrete'), light: B('luminax:white_luminax_block'),
      bar: B('luminax:cyan_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('minecraft:light_gray_concrete'), subWall: B('minecraft:gray_concrete'), stairs: B('minecraft:quartz_stairs'), rail: B('connectedglass:borderless_glass'),
      slope: B('minecraft:white_concrete'), trim: B('luminax:cyan_luminax_block'), support: B('minecraft:gray_concrete'), supportCap: B('minecraft:white_concrete'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('minecraft:light_gray_concrete'), yard: B('minecraft:light_gray_concrete'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('minecraft:quartz_block'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:white_luminax_block'),
    },
    // dark concrete, angled ceilings and bright neon edges
    'Neo lab': {
      wall: B('minecraft:gray_concrete'), base: B('minecraft:black_concrete'), pillar: B('minecraft:black_concrete'), skirting: B('minecraft:black_concrete'),
      accent: B('minecraft:cyan_concrete'), frame: B('minecraft:light_gray_concrete'), floor: B('minecraft:light_gray_concrete'),
      aisle: B('minecraft:gray_concrete'), ceiling: B('minecraft:black_concrete'), light: B('luminax:white_luminax_block'),
      bar: B('luminax:magenta_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('minecraft:gray_concrete'), subWall: B('minecraft:black_concrete'), stairs: B('minecraft:stone_brick_stairs'), rail: B('connectedglass:borderless_glass'),
      slope: B('minecraft:gray_concrete'), trim: B('luminax:green_luminax_block'), support: B('minecraft:black_concrete'), supportCap: B('minecraft:gray_concrete'),
      road: B('minecraft:gray_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('minecraft:gray_concrete'), yard: B('chisel:raw/gray_concrete'), green: B('minecraft:grass_block'), path: B('minecraft:light_gray_concrete'), plaza: B('minecraft:black_concrete'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:light_blue_luminax_block'),
    },
    'Dark industrial': {
      wall: byLabel('Solid Steel Machine Casing', B('minecraft:gray_concrete')), base: B('minecraft:black_concrete'), pillar: byLabel('Clean Stainless Steel Machine Casing', B('minecraft:black_concrete')),
      skirting: B('minecraft:black_concrete'), accent: B('minecraft:orange_concrete'), frame: B('minecraft:yellow_concrete'),
      floor: B('minecraft:gray_concrete'), aisle: B('create:weathered_iron_block'), ceiling: B('minecraft:black_concrete'), light: B('rechiseled:glowstone_tiles'),
      bar: B('luminax:orange_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('create:weathered_iron_block'), subWall: B('minecraft:black_concrete'), stairs: B('minecraft:stone_brick_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('minecraft:black_concrete'), trim: B('luminax:orange_luminax_block'), support: byLabel('Clean Stainless Steel Machine Casing', B('minecraft:black_concrete')), supportCap: B('immersiveengineering:sheetmetal_steel'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:yellow_concrete'), sidewalk: B('chisel:raw/gray_concrete'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:coarse_dirt'), plaza: B('immersiveengineering:sheetmetal_steel'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('chisel:panel/glowstone'),
    },
    // ---- classic themes: vanilla blocks and their Chisel variants
    // spruce and dark oak timber, oak floors and lantern light
    'Timber hall': {
      wall: B('minecraft:spruce_planks'), base: B('minecraft:spruce_log'), pillar: B('minecraft:dark_oak_log'), skirting: B('minecraft:dark_oak_planks'),
      accent: B('minecraft:acacia_planks'), frame: B('minecraft:dark_oak_log'), floor: B('minecraft:oak_planks'),
      aisle: B('minecraft:dark_oak_planks'), ceiling: B('minecraft:spruce_planks'), light: B('supplementaries:stone_lamp'),
      bar: B('minecraft:acacia_planks', 0, true), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:cobblestone'), subWall: B('minecraft:stone_bricks'), stairs: B('minecraft:spruce_stairs'), rail: B('minecraft:spruce_fence'),
      slope: B('minecraft:dark_oak_planks'), trim: B('minecraft:acacia_planks', 0, true), support: B('minecraft:dark_oak_log'), supportCap: B('minecraft:dark_oak_planks'),
      road: B('minecraft:cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('minecraft:dark_oak_planks'), lampPost: B('minecraft:spruce_fence'), streetLight: B('supplementaries:stone_lamp'),
    },
    // cobblestone and stone brick walls, cobblestone tile footings and spruce beams
    'Stone keep': {
      wall: B('minecraft:stone_bricks'), base: B('minecraft:cobblestone'), pillar: B('chisel:soft_bricks/cobblestone'), skirting: B('chisel:tiles_medium/cobblestone'),
      accent: B('minecraft:chiseled_stone_bricks'), frame: B('chisel:small_bricks/cobblestone'), floor: B('chisel:tiles_medium/stone'),
      aisle: B('chisel:large_tile/cobblestone'), ceiling: B('minecraft:spruce_planks'), light: B('minecraft:glowstone'),
      bar: B('supplementaries:stone_lamp'), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:cobblestone'), subWall: B('chisel:tiles_medium/cobblestone'), stairs: B('minecraft:stone_brick_stairs'), rail: B('minecraft:cobblestone_wall'),
      slope: B('minecraft:stone_bricks'), trim: B('supplementaries:stone_lamp'), support: B('chisel:soft_bricks/cobblestone'), supportCap: B('minecraft:chiseled_stone_bricks'),
      road: B('chisel:tiles_medium/cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('chisel:large_tile/stone'), lampPost: B('minecraft:cobblestone_wall'), streetLight: B('supplementaries:stone_lamp'),
    },
    'Castle': {
      wall: B('minecraft:tuff_bricks'), base: B('minecraft:polished_tuff'), pillar: B('minecraft:chiseled_tuff'), skirting: B('chisel:tiles_medium/cobblestone'),
      accent: B('minecraft:chiseled_tuff_bricks'), frame: B('minecraft:dark_oak_planks'), floor: B('chisel:tiles_medium/stone'),
      aisle: B('chisel:large_tile/cobblestone'), ceiling: B('minecraft:spruce_planks'), light: B('minecraft:glowstone'),
      bar: B('supplementaries:stone_lamp'), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:cobblestone'), subWall: B('chisel:tiles_medium/cobblestone'), stairs: B('minecraft:stone_brick_stairs'), rail: B('minecraft:cobblestone_wall'),
      slope: B('minecraft:tuff_bricks'), trim: B('supplementaries:stone_lamp'), support: B('chisel:soft_bricks/cobblestone'), supportCap: B('minecraft:chiseled_tuff_bricks'),
      road: B('chisel:tiles_medium/cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('chisel:large_tile/stone'), lampPost: B('minecraft:cobblestone_wall'), streetLight: B('supplementaries:stone_lamp'),
    },
    // nether brick and polished blackstone, glowstone light and magma glow
    'Nether fortress': {
      wall: B('minecraft:nether_bricks'), base: B('minecraft:polished_blackstone_bricks'), pillar: B('minecraft:polished_blackstone'), skirting: B('minecraft:red_nether_bricks'),
      accent: B('minecraft:red_nether_bricks'), frame: B('minecraft:chiseled_nether_bricks'), floor: B('minecraft:polished_blackstone_bricks'),
      aisle: B('minecraft:red_nether_bricks'), ceiling: B('minecraft:nether_bricks'), light: B('minecraft:glowstone'),
      bar: B('minecraft:magma_block', 0, true), glass: B('minecraft:tinted_glass'), window: B('minecraft:tinted_glass'),
      subFloor: B('minecraft:netherrack'), subWall: B('minecraft:blackstone'), stairs: B('minecraft:nether_brick_stairs'), rail: B('minecraft:nether_brick_fence'),
      slope: B('minecraft:nether_bricks'), trim: B('minecraft:magma_block', 0, true), support: B('minecraft:polished_blackstone'), supportCap: B('minecraft:chiseled_polished_blackstone'),
      road: B('minecraft:blackstone'), roadLine: B('minecraft:red_nether_bricks'), sidewalk: B('minecraft:polished_blackstone_bricks'), yard: B('minecraft:soul_soil'), green: B('minecraft:nether_wart_block'), path: B('minecraft:soul_soil'), plaza: B('minecraft:nether_bricks'), lampPost: B('minecraft:nether_brick_fence'), streetLight: B('minecraft:glowstone'),
    },
    // purpur and end stone bricks, obsidian streets and pale violet light
    'End city': {
      wall: B('minecraft:purpur_block'), base: B('minecraft:end_stone_bricks'), pillar: B('minecraft:purpur_pillar'), skirting: B('minecraft:end_stone_bricks'),
      accent: B('chisel:ornate/purpur'), frame: B('minecraft:end_stone_bricks'), floor: B('minecraft:end_stone_bricks'),
      aisle: B('chisel:large_tile/purpur'), ceiling: B('minecraft:purpur_block'), light: B('excessive_utilities:colored_glowstone_pink'),
      bar: B('chisel:prism/purpur', 0, true), glass: B('minecraft:purple_stained_glass'), window: B('minecraft:purple_stained_glass'),
      subFloor: B('minecraft:end_stone'), subWall: B('minecraft:end_stone_bricks'), stairs: B('minecraft:purpur_stairs'), rail: B('minecraft:end_stone_brick_wall'),
      slope: B('minecraft:purpur_block'), trim: B('chisel:prism/purpur', 0, true), support: B('minecraft:purpur_pillar'), supportCap: B('minecraft:end_stone_bricks'),
      road: B('minecraft:obsidian'), roadLine: B('minecraft:end_stone_bricks'), sidewalk: B('minecraft:end_stone_bricks'), yard: B('chisel:cracked/end_stone'), green: B('minecraft:end_stone'), path: B('chisel:cracked/purpur'), plaza: B('chisel:tiles_medium/purpur'), lampPost: B('minecraft:end_stone_brick_wall'), streetLight: B('excessive_utilities:colored_glowstone_pink'),
    },
    // ---- magical themes, for wizard towers: dark woods, old stone and cobble, accents in amethyst purple,
    // copper, brass and prismarine (with a colour per room, rooms take turns through all four)
    // Ars Nouveau sourcestone, archwood and soulwood, amethyst glow
    'Arcane sanctum': {
      wall: B('ars_nouveau:sourcestone_large_bricks'), base: B('ars_nouveau:sourcestone'), pillar: B('ars_nouveau:purple_archwood_log'), skirting: B('minecraft:dark_oak_planks'),
      accent: B('minecraft:amethyst_block'), frame: B('ars_nouveau:gilded_sourcestone_small_bricks'), floor: B('malum:soulwood_planks'),
      aisle: B('ars_nouveau:smooth_sourcestone_mosaic'), ceiling: B('minecraft:dark_oak_planks'), light: B('excessive_utilities:colored_glowstone_pink'),
      bar: B('minecraft:amethyst_block', 0, true), glass: B('minecraft:purple_stained_glass'), window: B('minecraft:purple_stained_glass'),
      subFloor: B('ars_nouveau:sourcestone'), subWall: B('minecraft:cobblestone'), stairs: B('malum:soulwood_planks_stairs'), rail: B('minecraft:dark_oak_fence'),
      slope: B('minecraft:dark_oak_planks'), trim: B('minecraft:amethyst_block', 0, true), support: B('ars_nouveau:purple_archwood_log'), supportCap: B('ars_nouveau:sourcestone'),
      road: B('minecraft:cobblestone'), roadLine: B('ars_nouveau:sourcestone'), sidewalk: B('ars_nouveau:smooth_sourcestone_basketweave'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('ars_nouveau:sourcestone_large_bricks'), lampPost: B('minecraft:dark_oak_fence'), streetLight: B('excessive_utilities:colored_glowstone_pink'),
    },
    // cobblestone and dark oak, cut copper bands and lantern light
    "Alchemist's tower": {
      wall: B('chisel:soft_bricks/cobblestone'), base: B('chisel:tiles_medium/cobblestone'), pillar: B('minecraft:dark_oak_log'), skirting: B('minecraft:dark_oak_planks'),
      accent: B('minecraft:waxed_cut_copper'), frame: B('minecraft:dark_oak_log'), floor: B('minecraft:dark_oak_planks'),
      aisle: B('chisel:tiles_medium/cobblestone'), ceiling: B('minecraft:dark_oak_planks'), light: B('chisel:solid_bricks/glowstone'),
      bar: B('minecraft:waxed_copper_block', 0, true), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:cobblestone'), subWall: B('chisel:tiles_medium/cobblestone'), stairs: B('minecraft:dark_oak_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('minecraft:dark_oak_planks'), trim: B('minecraft:waxed_copper_block', 0, true), support: B('minecraft:dark_oak_log'), supportCap: B('minecraft:waxed_chiseled_copper'),
      road: B('minecraft:cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:coarse_dirt'), plaza: B('chisel:large_tile/cobblestone'), lampPost: B('minecraft:dark_oak_fence'), streetLight: B('chisel:solid_bricks/glowstone'),
    },
    // stone brick and spruce, brass bands and gold-edged glass
    'Brass observatory': {
      wall: B('minecraft:stone_bricks'), base: B('chisel:soft_bricks/stone'), pillar: B('minecraft:spruce_log'), skirting: B('minecraft:spruce_planks'),
      accent: B('create:brass_block'), frame: B('create:brass_casing'), floor: B('minecraft:spruce_planks'),
      aisle: B('chisel:large_tile/stone'), ceiling: B('minecraft:spruce_planks'), light: B('chisel:panel/glowstone'),
      bar: B('chisel:plates/gold_block', 0, true), glass: B('chisel:steelframe/glass'), window: B('chisel:steelframe/glass'),
      subFloor: B('minecraft:stone_bricks'), subWall: B('minecraft:cobblestone'), stairs: B('minecraft:spruce_stairs'), rail: B('create:brass_bars'),
      slope: B('minecraft:spruce_planks'), trim: B('chisel:plates/gold_block', 0, true), support: B('create:brass_casing'), supportCap: B('chisel:ornate/stone'),
      road: B('chisel:tiles_medium/cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('chisel:large_tile/stone'), lampPost: B('minecraft:spruce_fence'), streetLight: B('chisel:panel/glowstone'),
    },
    // cobblestone tiles and spruce under dark oak, prismarine bands and sea-green lamps
    'Tidecaller': {
      wall: B('chisel:tiles_medium/cobblestone'), base: B('chisel:large_tile/cobblestone'), pillar: B('minecraft:spruce_log'), skirting: B('minecraft:spruce_planks'),
      accent: B('chisel:tiles_medium/prismarine'), frame: B('minecraft:prismarine_bricks'), floor: B('minecraft:spruce_planks'),
      aisle: B('minecraft:stone_bricks'), ceiling: B('minecraft:dark_oak_planks'), light: B('minecraft:sea_lantern'),
      bar: B('chisel:tiles_medium/prismarine', 0, true), glass: B('minecraft:cyan_stained_glass'), window: B('minecraft:cyan_stained_glass'),
      subFloor: B('minecraft:cobblestone'), subWall: B('chisel:tiles_medium/cobblestone'), stairs: B('minecraft:spruce_stairs'), rail: B('minecraft:warped_fence'),
      slope: B('minecraft:spruce_planks'), trim: B('chisel:tiles_medium/prismarine', 0, true), support: B('minecraft:spruce_log'), supportCap: B('minecraft:dark_prismarine'),
      road: B('minecraft:cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('minecraft:prismarine_bricks'), lampPost: B('minecraft:warped_fence'), streetLight: B('minecraft:sea_lantern'),
    },
    // ---- themes: industry, labs and cities
    // sheet steel, industrial iron and hazard stripes
    'Industrial': {
      wall: B('immersiveengineering:sheetmetal_colored_gray'), base: B('immersiveengineering:sheetmetal_steel'), pillar: B('create:industrial_iron_block'), skirting: B('chipped:hazard_yellow_concrete'),
      accent: B('minecraft:orange_concrete'), frame: B('chipped:hazard_yellow_concrete'), floor: B('immersiveengineering:concrete_tile'),
      aisle: B('chipped:hazard_gray_concrete'), ceiling: B('immersiveengineering:sheetmetal_steel'), light: B('rechiseled:glowstone_tiles'),
      bar: B('luminax:orange_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('create:railway_casing'), subWall: B('immersiveengineering:concrete_brick'), stairs: B('minecraft:stone_brick_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('immersiveengineering:sheetmetal_colored_gray'), trim: B('luminax:orange_luminax_block'), support: B('create:industrial_iron_block'), supportCap: B('immersiveengineering:sheetmetal_steel'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:yellow_concrete'), sidewalk: B('minecraft:light_gray_concrete'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('rechiseled:cobblestone_pulverized'), plaza: B('create:andesite_casing'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('chisel:panel/glowstone'),
    },
    // enamelled lab panels and tiles, quartz lamps
    'Research lab': {
      wall: B('chisel:panel/white_concrete'), base: B('chisel:panel/light_gray_concrete'), pillar: B('chisel:large_tile/quartz'), skirting: B('chisel:tiles_medium/light_gray_concrete'),
      accent: B('minecraft:light_blue_concrete'), frame: B('chisel:panel/light_gray_concrete'), floor: B('chisel:large_tile/white_concrete'),
      aisle: B('chisel:tiles_small/light_gray_concrete'), ceiling: B('chisel:tiles_medium/white_concrete'), light: B('minecraft:sea_lantern'),
      bar: B('luminax:light_blue_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('chisel:tiles_medium/light_gray_concrete'), subWall: B('chisel:panel/light_gray_concrete'), stairs: B('minecraft:quartz_stairs'), rail: B('ae2:quartz_glass'),
      slope: B('chisel:panel/white_concrete'), trim: B('luminax:light_blue_luminax_block'), support: B('chisel:large_tile/quartz'), supportCap: B('chisel:panel/light_gray_concrete'),
      road: B('minecraft:gray_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('minecraft:light_gray_concrete'), yard: B('minecraft:light_gray_concrete'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('chisel:tiles_medium/quartz'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:white_luminax_block'),
    },
    // armour plating, dark glass and cold blue light
    'Space station': {
      wall: B('chisel:panel/gray_concrete'), base: B('chisel:panel/deepslate'), pillar: B('chisel:panel/black_concrete'), skirting: B('chisel:cut/gray_concrete'),
      accent: B('minecraft:cyan_concrete'), frame: B('chisel:panel/black_concrete'), floor: B('chisel:large_tile/gray_concrete'),
      aisle: B('chisel:tiles_medium/light_gray_concrete'), ceiling: B('chisel:tiles_medium/cyan_concrete'), light: B('luminax:white_luminax_block'),
      bar: B('luminax:light_blue_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('chisel:raw/gray_concrete'), subWall: B('chisel:panel/deepslate'), stairs: B('minecraft:deepslate_tile_stairs'), rail: B('connectedglass:tinted_borderless_glass_gray'),
      slope: B('chisel:panel/gray_concrete'), trim: B('luminax:light_blue_luminax_block'), support: B('chisel:panel/black_concrete'), supportCap: B('chisel:panel/deepslate'),
      road: B('minecraft:gray_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('chisel:panel/light_gray_concrete'), yard: B('immersiveengineering:sheetmetal_iron'), green: B('minecraft:grass_block'), path: B('chisel:panel/light_gray_concrete'), plaza: B('chisel:panel/deepslate'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:light_blue_luminax_block'),
    },
    // brick, bronze and copper, warm lamps and wooden floors
    'Steam era': {
      wall: B('chisel:soft_bricks/bricks'), base: B('create:copper_tiles'), pillar: B('minecraft:waxed_copper_block'), skirting: B('minecraft:waxed_chiseled_copper'),
      accent: B('minecraft:orange_terracotta'), frame: B('create:brass_casing'), floor: B('minecraft:spruce_planks'),
      aisle: B('chisel:rivets/iron_block'), ceiling: B('minecraft:dark_oak_planks'), light: B('chisel:solid_bricks/glowstone'),
      bar: B('minecraft:waxed_copper_grate', 0, true), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('chisel:chaotic_bricks/bricks'), subWall: B('minecraft:bricks'), stairs: B('minecraft:spruce_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('minecraft:waxed_copper_block'), trim: B('rechiseled:glowstone_tiles'), support: B('create:copper_casing'), supportCap: B('create:copper_tiles'),
      road: B('minecraft:cobblestone'), roadLine: B('minecraft:smooth_stone'), sidewalk: B('minecraft:bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:coarse_dirt'), plaza: B('minecraft:stone_bricks'), lampPost: B('minecraft:nether_brick_fence'), streetLight: B('minecraft:glowstone'),
    },
    // cement towers, asphalt streets and street lights
    'Cityscape': {
      wall: B('chisel:raw/light_gray_concrete'), base: B('chisel:raw/gray_concrete'), pillar: B('chisel:cut/light_gray_concrete'), skirting: B('immersiveengineering:concrete_brick'),
      accent: B('minecraft:yellow_concrete'), frame: B('chisel:raw/gray_concrete'), floor: B('chisel:large_tile/stone'),
      aisle: B('chisel:road/stone'), ceiling: B('chisel:raw/stone'), light: B('chisel:tiles_medium/glowstone'),
      bar: B('luminax:yellow_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('chisel:cracked/black_concrete'), subWall: B('immersiveengineering:concrete'), stairs: B('minecraft:stone_brick_stairs'), rail: B('create:andesite_bars'),
      slope: B('chisel:raw/light_gray_concrete'), trim: B('luminax:yellow_luminax_block'), support: B('chisel:cut/light_gray_concrete'), supportCap: B('chisel:raw/gray_concrete'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('chisel:raw/light_gray_concrete'), yard: B('chisel:raw/gray_concrete'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('minecraft:smooth_stone'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:white_luminax_block'),
    },
    // sheet metal sheds, hazard-striped columns and plain concrete floors
    'Warehouse': {
      wall: B('immersiveengineering:sheetmetal_iron'), base: B('chisel:raw/gray_concrete'), pillar: B('create:industrial_iron_block'), skirting: B('chipped:hazard_yellow_concrete'),
      accent: B('minecraft:yellow_concrete'), frame: B('chipped:hazard_black_concrete'), floor: B('chisel:large_tile/light_gray_concrete'),
      aisle: B('immersiveengineering:sheetmetal_colored_light_gray'), ceiling: B('chisel:plates/iron_block'), light: B('chisel:tiles_medium/glowstone'),
      bar: B('luminax:orange_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('immersiveengineering:concrete_tile'), subWall: B('immersiveengineering:concrete'), stairs: B('minecraft:stone_brick_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('immersiveengineering:sheetmetal_iron'), trim: B('luminax:orange_luminax_block'), support: B('create:industrial_iron_block'), supportCap: B('chisel:raw/gray_concrete'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:yellow_concrete'), sidewalk: B('minecraft:light_gray_concrete'), yard: B('chisel:raw/gray_concrete'), green: B('minecraft:grass_block'), path: B('rechiseled:cobblestone_pulverized'), plaza: B('minecraft:light_gray_concrete'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('chisel:panel/glowstone'),
    },
    // white quartz and porcelain, planted walkways and soft green light
    'Utopia': {
      wall: B('chisel:raw/white_concrete'), base: B('minecraft:quartz_block'), pillar: B('minecraft:quartz_pillar'), skirting: B('minecraft:chiseled_quartz_block'),
      accent: B('minecraft:lime_concrete'), frame: B('minecraft:quartz_block'), floor: B('minecraft:calcite'),
      aisle: B('chisel:cut/white_concrete'), ceiling: B('chisel:soft_bricks/white_concrete'), light: B('minecraft:sea_lantern'),
      bar: B('luminax:green_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('minecraft:calcite'), subWall: B('minecraft:quartz_block'), stairs: B('minecraft:quartz_stairs'), rail: B('ae2:quartz_glass'),
      slope: B('minecraft:quartz_block'), trim: B('luminax:lime_luminax_block'), support: B('minecraft:quartz_pillar'), supportCap: B('minecraft:chiseled_quartz_block'),
      road: B('minecraft:light_gray_concrete'), roadLine: B('minecraft:white_concrete'), sidewalk: B('minecraft:quartz_block'), yard: B('minecraft:smooth_sandstone'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('minecraft:quartz_block'), lampPost: B('immersiveengineering:steel_fence'), streetLight: B('luminax:white_luminax_block'),
    },
    // deepslate and blackstone vaults lit by lanterns
    'Deep bunker': {
      wall: B('minecraft:deepslate_bricks'), base: B('minecraft:blackstone'), pillar: B('chisel:ornate/stone'), skirting: B('minecraft:blackstone'),
      accent: B('minecraft:red_terracotta'), frame: B('minecraft:tuff'), floor: B('minecraft:polished_andesite'),
      aisle: B('chisel:large_tile/gray_concrete'), ceiling: B('minecraft:deepslate_bricks'), light: B('luminax:light_blue_luminax_block'),
      bar: B('luminax:light_blue_luminax_block'), glass: B('connectedglass:borderless_glass'), window: B('connectedglass:borderless_glass'),
      subFloor: B('minecraft:cobbled_deepslate'), subWall: B('minecraft:blackstone'), stairs: B('minecraft:deepslate_brick_stairs'), rail: B('create:copper_bars'),
      slope: B('minecraft:deepslate_bricks'), trim: B('luminax:light_blue_luminax_block'), support: B('chisel:ornate/stone'), supportCap: B('minecraft:blackstone'),
      road: B('chisel:cracked/black_concrete'), roadLine: B('minecraft:yellow_concrete'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:coarse_dirt'), plaza: B('minecraft:blackstone'), lampPost: B('minecraft:nether_brick_fence'), streetLight: B('chisel:panel/glowstone'),
    },
    // (pyramid phase 1) smooth sandstone casing, small sandstone blocks, glyph bands and gold: a pyramid's capstone,
    // its wall bars and trim are glowing gold
    'Desert tomb': {
      wall: B('chisel:ornate/sandstone'), base: B('minecraft:smooth_sandstone'), pillar: B('chisel:soft_bricks/sandstone'), skirting: B('minecraft:smooth_sandstone'),
      accent: B('chisel:glyphs/sandstone'), frame: B('minecraft:chiseled_sandstone'), floor: B('chisel:mosaic/sandstone'),
      aisle: B('chisel:large_tile/sandstone'), ceiling: B('minecraft:smooth_sandstone'), light: B('chisel:ornate/glowstone'),
      bar: B('minecraft:gold_block', 0, true), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:sandstone'), subWall: B('minecraft:smooth_sandstone'), stairs: B('minecraft:sandstone_stairs'), rail: B('minecraft:oak_fence'),
      slope: B('minecraft:smooth_sandstone'), trim: B('minecraft:gold_block', 0, true), support: B('chisel:soft_bricks/sandstone'), supportCap: B('chisel:small_bricks/sandstone'),
      road: B('minecraft:sandstone'), roadLine: B('minecraft:cut_sandstone'), sidewalk: B('minecraft:smooth_sandstone'), yard: B('minecraft:sandstone'), green: B('minecraft:grass_block'), path: B('chisel:tiles_medium/sandstone'), plaza: B('chisel:large_tile/sandstone'), lampPost: B('minecraft:oak_fence'), streetLight: B('supplementaries:stone_lamp'),
    },
    // (pyramid phase 7) black metal and obsidian, with green light running through it: the channels, bars and
    // capstone of a tomb-world pyramid glow green
    'Tomb world': {
      wall: B('chisel:tiles_medium/gray_concrete'), base: B('chisel:panel/deepslate'), pillar: B('minecraft:crying_obsidian'), skirting: B('chisel:cut/gray_concrete'),
      accent: B('chisel:gears/iron_block'), frame: B('chisel:panel/stone'), floor: B('minecraft:deepslate_bricks'),
      aisle: B('chisel:vents/iron_block'), ceiling: B('minecraft:deepslate_tiles'), light: B('excessive_utilities:colored_glowstone_lime'),
      bar: B('luminax:green_luminax_block'), glass: B('chisel:ironfencemodern/glass'), window: B('chisel:ironfencemodern/glass'),
      subFloor: B('minecraft:deepslate_tiles'), subWall: B('chisel:panel/deepslate'), stairs: B('minecraft:deepslate_tile_stairs'), rail: B('minecraft:iron_bars'),
      slope: B('chisel:panel/deepslate'), trim: B('luminax:green_luminax_block'), support: B('minecraft:crying_obsidian'), supportCap: B('chisel:panel/deepslate'),
      road: B('minecraft:obsidian'), roadLine: B('luminax:green_luminax_block'), sidewalk: B('minecraft:deepslate_tiles'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:soul_soil'), path: B('minecraft:coarse_dirt'), plaza: B('minecraft:deepslate_bricks'), lampPost: B('minecraft:nether_brick_fence'), streetLight: B('excessive_utilities:colored_glowstone_lime'),
      spire: B('minecraft:obsidian'), worn: B('minecraft:cracked_deepslate_tiles'),
    },
    // (pyramid phase 7) a ruin in the jungle: pale limestone, carved mazestone, jungle wood and gold, with mossy stone
    // brick along its foot, stairs and slopes (the one theme with mossy blocks)
    'Jungle temple': {
      wall: B('create:small_limestone_bricks'), base: B('minecraft:mossy_stone_bricks'), pillar: B('create:polished_cut_limestone'), skirting: B('chisel:small_bricks/andesite'),
      accent: B('chisel:ornate/andesite'), frame: B('minecraft:jungle_log'), floor: B('create:cut_limestone_bricks'),
      aisle: B('chisel:small_bricks/andesite'), ceiling: B('minecraft:jungle_planks'), light: B('minecraft:glowstone'),
      bar: B('minecraft:gold_block', 0, true), glass: B('minecraft:glass'), window: B('minecraft:glass'),
      subFloor: B('minecraft:stone_bricks'), subWall: B('chisel:small_bricks/andesite'), stairs: B('minecraft:mossy_stone_brick_stairs'), rail: B('minecraft:cobblestone_wall'),
      slope: B('minecraft:mossy_stone_bricks'), trim: B('minecraft:gold_block', 0, true), support: B('minecraft:jungle_log'), supportCap: B('create:polished_cut_limestone'),
      road: B('minecraft:cobblestone'), roadLine: B('create:polished_cut_limestone'), sidewalk: B('minecraft:stone_bricks'), yard: B('rechiseled:cobblestone_pulverized'), green: B('minecraft:grass_block'), path: B('minecraft:dirt_path'), plaza: B('create:cut_limestone_bricks'), lampPost: B('minecraft:cobblestone_wall'), streetLight: B('minecraft:glowstone'),
      worn: B('minecraft:moss_block'),
    },
  };
}

// themes Randomize gives mostly to pyramids, tombs and necropolises, picked from the seed (randomize.js), apart from
// the themes it picks for every base
export const RANDOM_LATER = ['Desert tomb', 'Tomb world', 'Jungle temple'];

export const DEFAULT = () => ({
  style: 'cross', width: 64, length: 64, rooms: 9, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
  hall: 8, skybridge: true, floatBridges: false, roomH: 14, hubH: 14, corrH: 14, doorH: 7, basement: false, basementH: 4, groundFill: false, floors: 1, storeyH: 6, service: false, serviceH: 2, floorPlans: [], symmetric: false, mirror: false,
  floorStyle: 'aisle', padSize: 'auto', massing: 'none', stairTowers: '0', castlePlan: 'random', castleTowers: 'random', pyramidRoof: 'off', pyramidPlan: 'random', pyramidTop: 'auto', pyramidRooms: 'chambers', pyramidFaces: 'smooth', terraceDepth: 6, pyramidStairs: 'inside', pyramidEntrance: false, pyramidGallery: false, roofComb: false, decay: false, faceBands: 'off', capstoneBlock: 'auto', capstoneSize: '5', cornerRidges: false, serdab: false, lightSlot: false, sarcophagus: false, necroPlace: 'middle', necroDecor: false, tombDetails: false, corbelCeilings: false, wallNiches: false, obelisks: 'off', taludTablero: false, roofCombs: false, ridgeLines: false, panelledWall: false, districtCauseway: false, cryptLevels: 0, hiddenChamber: false, pyramidShafts: false, relievingChambers: false, tombLevels: 2, tombDescent: 'corridor', tombEntrance: 'mastaba', tombAxis: 'straight', tombWell: false, cryptHalls: false, necroSats: 2, causeway: true, enclosure: 'single', avenue: 'statues', sacredLake: true, mastabas: true, crenels: 'auto', portcullis: false, barbican: false, moat: false, moatWater: false, drawbridge: false, towerRoof: 'auto', flankTowers: false, machicolations: false, bartizans: false, talus: false, grandEntrance: false, perimeterWall: false, bentApproach: false, water: false, parapetLamps: false, corridorEdges: 'light', windows: 'slots', courtyard: 'glass', lightSpacing: 5,
  noLights: false, autoLight: true, floorLights: true, ceilingLights: true, wallBars: true, bands: true, courtWindows: true, courtLights: true, domeGlow: true, hangTurrets: true, streetLamps: true, parapet: true,
  atrium: 2, overhang: 0, pillarSpacing: 8, shapes: true, chamfer: true, trim: true, bevel: true, roofSlope: true,
  wheelPads: 4, wheelMachines: 10, wheelPower: 75, wheelColours: 'quest', wheelRail: true,
  palette: null, preset: 'White lab', perRoom: true, roomOverrides: {}, roomNames: {}, allRoomSize: null, locks: [], roomShape: 'rect', roundRoof: 'dome', oddRooms: false,
  origin: [0, 64, 0], facing: 0, gradients: {}, progress: null,
});

// every setting a plan of this planner can hold: the defaults, and those the page adds as it is used (the
// palette generator's). A plan with others was made with a newer planner .
export const PLAN_KEYS = () => [...Object.keys(DEFAULT()), 'paletteFrom', 'paletteGen', 'accentShift'];

// a saved plan, share link or project completed as the page completes it: the defaults under it, its theme's
// blocks under its palette (roles added since it was saved)
export function adoptSettings(obj, cat) {
  // projects saved before origins became neutral carried one specific site; reset it
  if (obj && String(obj.origin) === '-1238,62,-974') obj = { ...obj, origin: DEFAULT().origin };
  const S = { ...DEFAULT(), ...obj };
  const all = presets(cat);
  S.palette = { ...(all[S.preset] || all['White lab']), ...(S.palette || {}) };
  return S;
}

// the latest tier among a set of block references
export const maxTier = (cat, refs) => refs.reduce((m, r) => { const i = r && blockInfo(cat, r); return i ? Math.max(m, i.tier ?? 0) : m; }, 0);
// (the castle gate's parts don't count: they are the same in every theme, and only castles use them)
export const presetTier = (cat, name) => maxTier(cat, Object.entries(presets(cat)[name] || {}).filter(([k]) => !ROLES.find(r => r.key === k)?.castle).map(([, v]) => v));

// Adapt to my tier: every block above the player's tier swapped for the nearest in colour of the same kind
// that they can make (standIn in colour.js). Gradients swap their stops and steps the same way. Changes S in
// place and returns the swaps made, [{ from, to }], one per different block. Which blocks the player can make
// is colour.js setProgress, as the caller set it.
export function adaptToTier(S, cat) {
  const swaps = new Map();
  const swap = ref => {
    if (!ref) return ref;
    const i = blockInfo(cat, ref);
    if (!i || canMake(i)) return ref;
    const k = `${ref.id}:${ref.meta | 0}`;
    if (!swaps.has(k)) swaps.set(k, { from: i, to: standIn(i, cat.rows) });
    const to = swaps.get(k).to;
    return to ? { id: to.id, meta: to.meta, glow: !!ref.glow && !to.light } : ref;
  };
  S.palette = Object.fromEntries(Object.entries(S.palette).map(([k, r]) => [k, swap(r)]));
  for (const g of Object.values(S.gradients || {})) {
    if (!g) continue;
    g.stops = (g.stops || []).map(swap);
    g.steps = (g.steps || []).map(swap);
  }
  for (const ov of Object.values(S.roomOverrides || {})) for (const k of ['accent', 'bar']) if (ov[k]) ov[k] = swap(ov[k]);
  return [...swaps.values()];
}
