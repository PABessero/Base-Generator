// FramedBlocks pieces for the planner's shapes. The engine keeps a slope as { shape, side, turn } (the numbering of
// ArchitectureCraft, which the original planner cuts its slopes with: shapes.js); here each becomes the framed block
// and block state with the same solid part. The tables were worked out by comparing every state's collision shape, as
// the game reports it (tests/data/framed-shapes.json, from tools/blockdump), with the engine's own geometry, and
// tests/export.test.mjs checks them the same way.
import { SHAPE } from './shapes.js';

// side * 4 + turn -> the state's properties
const SLOPE = ('south bottom|east bottom|north bottom|west bottom|north top|east top|south top|west top|north bottom|east horizontal|north top|north horizontal|' +
  'south bottom|west horizontal|south top|south horizontal|west bottom|north horizontal|west top|west horizontal|east bottom|south horizontal|east top|east horizontal')
  .split('|').map(s => { const [facing, type] = s.split(' '); return { facing, type }; });
const CORNER = [];
for (const f of ['west', 'south', 'east', 'north']) CORNER.push({ facing: f, type: 'bottom' });
for (const f of ['north', 'east', 'south', 'west']) CORNER.push({ facing: f, type: 'top' });
for (const facing of ['north', 'south', 'west', 'east']) for (const t of ['bottom_left', 'bottom_right', 'top_right', 'top_left']) CORNER.push({ facing, type: `horizontal_${t}` });
const PRISM = 'WSENnesw' + 'NEenSWws' + 'WNnwESse';       // the direction it faces; small letters hang from the top
const NAME = { W: 'west', S: 'south', E: 'east', N: 'north' };
const prism = i => ({ facing: NAME[PRISM[i].toUpperCase()], top: String(PRISM[i] !== PRISM[i].toUpperCase()) });

const PIECE = {
  [SHAPE.roof]: ['framed_slope', i => SLOPE[i]],
  [SHAPE.roofOuter]: ['framed_corner_slope', i => CORNER[i]],
  [SHAPE.roofInner]: ['framed_inner_corner_slope', i => CORNER[i]],
  [SHAPE.bevelOuter]: ['framed_prism_corner', prism],
  [SHAPE.bevelInner]: ['framed_inner_prism_corner', prism],
  [SHAPE.slab]: ['framed_slab', i => ({ top: String(i >= 4) })],
  [SHAPE.pillar]: ['framed_pillar', i => ({ axis: i < 8 ? 'y' : i < 16 ? 'z' : 'x' })],
};
// a block with a shape, or lit with glowstone dust, is built as a framed block
export const isFramed = p => !!p && (!!p.glow || p.shape != null);
export const framedId = p => `framedblocks:${p.shape == null ? 'framed_cube' : PIECE[p.shape][0]}`;
// the piece and how it is turned
export const framedShape = p => ({ name: framedId(p), props: p.shape == null ? {} : PIECE[p.shape][1]((p.side | 0) * 4 + (p.turn | 0)) });
// ...and the parts of its state FramedBlocks works out from the block it looks like, when a player puts that on it.
// Pasted and schematic-built blocks aren't always given that chance, and a piece without `glowing` gives no light. Every
// block a frame can look like here is a full, solid one (the catalogue's noFrame marks the rest).
const NOT_SOLID = new Set([SHAPE.bevelOuter, SHAPE.pillar]);      // these pieces have no `solid`
export const framedSolid = p => !NOT_SOLID.has(p.shape);
export function framedState(p) {
  const { name, props } = framedShape(p);
  return { name, props: { ...props, ...(framedSolid(p) ? { solid: 'true' } : {}), ...(p.glow || p.light > 0 ? { glowing: 'true' } : {}) } };
}
// names of the framed pieces, as the game shows them
export const FRAMED_NAME = { framed_cube: 'Framed Cube', framed_slope: 'Framed Slope', framed_corner_slope: 'Framed Corner Slope', framed_inner_corner_slope: 'Framed Inner Corner Slope',
  framed_prism_corner: 'Framed Prism Corner', framed_inner_prism_corner: 'Framed Inner Prism Corner', framed_slab: 'Framed Slab', framed_pillar: 'Framed Pillar' };
