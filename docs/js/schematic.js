// Exports for Minecraft 1.21.1, as NBT bytes before gzip (the page gzips them). Two files:
//   structureNBT   a vanilla structure (.nbt), which Create's Schematic Table and Schematicannon read
//   spongeNBT      a Sponge schematic (.schem), for WorldEdit and other editors
// and setblockCommands for a command list. The engine's model keeps blocks as { id, meta }, meta in the few 1.7.10
// forms it still uses for direction (stairs 0-7, ladder 2-5, a log's axis in bits 2-3); blockState turns each one into
// a 1.21 block state, working out what the game would from the blocks around it (stair corners, fence, pane and wall
// connections), since pasted blocks aren't always updated. Sloped and glowing blocks become FramedBlocks (framed.js),
// which keep the block they look like in a block entity.
import { faceMask } from './shapes.js';
import { isFramed, framedState } from './framed.js';

export const DATA_VERSION = 3955;           // Minecraft 1.21.1
// the largest file Create takes on the pack's server settings (create-server.toml maxTotalSchematicSize, in KB)
export const CREATE_LIMIT = 256 * 1024;

// UTF-8 bytes of a string, as TextEncoder gives them (a lone surrogate becomes U+FFFD)
export function utf8(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xe000) {
      const d = s.charCodeAt(i + 1);
      if (c < 0xdc00 && d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
      else c = 0xfffd;
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}

class W {
  constructor() { this.buf = new Uint8Array(1 << 16); this.n = 0; }
  need(k) { if (this.n + k > this.buf.length) { let m = this.buf.length * 2; while (m < this.n + k) m *= 2; const b = new Uint8Array(m); b.set(this.buf.subarray(0, this.n)); this.buf = b; } }
  u8(v) { this.need(1); this.buf[this.n++] = v & 255; }
  i16(v) { this.need(2); this.buf[this.n++] = (v >> 8) & 255; this.buf[this.n++] = v & 255; }
  i32(v) { this.need(4); for (let s = 24; s >= 0; s -= 8) this.buf[this.n++] = (v >> s) & 255; }
  str(s) { const b = utf8(s); this.i16(b.length); this.bytes(b); }
  bytes(b) { this.need(b.length); this.buf.set(b, this.n); this.n += b.length; }
  out() { return this.buf.slice(0, this.n); }
}

// tiny typed NBT model: ['byte'|'short'|'int'|'string'|'bytes'|'ints'|'list'|'compound', value]
const TAG = { byte: 1, short: 2, int: 3, bytes: 7, string: 8, list: 9, compound: 10, ints: 11 };
function payload(w, t, v) {
  switch (t) {
    case 'byte': w.u8(v); break;
    case 'short': w.i16(v); break;
    case 'int': w.i32(v); break;
    case 'string': w.str(v); break;
    case 'bytes': w.i32(v.length); w.bytes(v); break;
    case 'ints': w.i32(v.length); for (const n of v) w.i32(n); break;
    case 'list': { const [et, items] = v; w.u8(items.length ? TAG[et] : 0); w.i32(items.length); for (const it of items) payload(w, et, it); break; }
    case 'compound': for (const [k, [tt, vv]] of Object.entries(v)) { w.u8(TAG[tt]); w.str(k); payload(w, tt, vv); } w.u8(0); break;
  }
}
export function nbtBytes(rootName, compound) {
  const w = new W();
  w.u8(10); w.str(rootName); payload(w, 'compound', compound);
  return w.out();
}

// ---------------------------------------------------------------- block states
// how a block connects or turns: from the catalogue's lists (pipeline.js catalogFrom) where it knows the block, else by name
const byName = id => /stairs?(_\w+)?$|:stairs_/.test(id) ? 'stairs' : /_fence$/.test(id) || id === 'minecraft:fence' ? 'fence' : /_wall$/.test(id) ? 'wall' : /_pane$|_bars$/.test(id) ? 'pane'
  : /(^|_)ladder$/.test(id.split(':')[1] || '') ? 'ladder' : /(^|_)chain$/.test(id.split(':')[1] || '') ? 'chain' : /_leaves$/.test(id) ? 'leaves' : /_(log|wood|stem|hyphae|pillar)$/.test(id) ? 'pillar' : '';
let KINDS = null;                            // Map id -> kind
export const setKinds = kinds => { KINDS = kinds ? new Map(Object.entries(kinds).flatMap(([k, ids]) => ids.map(id => [id, k]))) : null; };
export const kindOf = id => (KINDS && KINDS.get(id)) || (KINDS ? '' : byName(id));

const SIDES = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const STAIR_FACING = ['east', 'west', 'south', 'north'];
const LADDER_FACING = { 2: 'north', 3: 'south', 4: 'west', 5: 'east' };
const CCW = { north: 'west', west: 'south', south: 'east', east: 'north' }, OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const isStair = p => !!p && !isFramed(p) && kindOf(p.id) === 'stairs';

// { name, props } of a block; at(dx, dy, dz) gives the palette entry beside it (null for air)
export function blockState(p, at = () => null) {
  if (isFramed(p)) return framedState(p);
  const kind = kindOf(p.id), m = p.meta | 0;
  if (kind === 'stairs') return { name: p.id, props: { facing: STAIR_FACING[m & 3], half: m & 4 ? 'top' : 'bottom', shape: stairShape(m, at) } };
  if (kind === 'ladder') return { name: p.id, props: { facing: LADDER_FACING[m] || 'north' } };
  if (kind === 'pillar') return { name: p.id, props: { axis: (m & 12) === 4 ? 'x' : (m & 12) === 8 ? 'z' : 'y' } };
  if (kind === 'chain') return { name: p.id, props: { axis: 'y' } };
  if (kind === 'leaves') return { name: p.id, props: { persistent: 'true' } };      // so they don't decay
  if (kind === 'fence' || kind === 'pane' || kind === 'wall') {
    const on = {};
    for (const [k, [x, z]] of Object.entries(SIDES)) on[k] = joins(p, kind, at(x, 0, z), [x, 0, z]);
    if (kind !== 'wall') return { name: p.id, props: Object.fromEntries(Object.entries(on).map(([k, v]) => [k, String(v)])) };
    // a wall: tall on the sides something above covers, and a post unless it runs straight through
    const up = at(0, 1, 0), upWall = up && !isFramed(up) && kindOf(up.id) === 'wall', covered = up && !upWall && faceMask(up, [0, -1, 0]) === 0xffff && !partial(up);
    const props = {};
    for (const [k, [x, z]] of Object.entries(SIDES)) props[k] = !on[k] ? 'none' : covered || (upWall && joins(up, 'wall', at(x, 1, z), [x, 0, z])) ? 'tall' : 'low';
    const straight = on.north === on.south && on.east === on.west && (on.north || on.east);
    const upPost = upWall && !(['north', 'east'].some(k => { const o = OPP[k], s = d => joins(up, 'wall', at(SIDES[d][0], 1, SIDES[d][1]), [SIDES[d][0], 0, SIDES[d][1]]); return s(k) && s(o); }));
    props.up = String(!straight || upPost || (!!up && !upWall && !covered));
    return { name: p.id, props };
  }
  return { name: p.id, props: {} };
}
const partial = p => p.shape == null && !p.glow && !!(p.flags & 4);
// whether a fence, pane or wall joins the block beside it: its own kind, or a full face
function joins(p, kind, q, d) {
  if (!q) return false;
  const k = isFramed(q) ? '' : kindOf(q.id);
  if (kind === 'fence' && k === 'fence') return /nether_brick/.test(p.id) === /nether_brick/.test(q.id);
  if ((kind === 'pane' || kind === 'wall') && (k === 'pane' || k === 'wall')) return true;
  if (k === 'stairs') return false;
  return k !== 'leaves' && !partial(q) && !/:water$/.test(q.id) && faceMask(q, d, -1) === 0xffff;
}
// a stair's corner, as the game's StairBlock works it out
function stairShape(m, at) {
  const f = STAIR_FACING[m & 3], half = m & 4, axis = d => (d === 'north' || d === 'south' ? 'z' : 'x');
  const near = d => { const q = at(SIDES[d][0], 0, SIDES[d][1]); return isStair(q) ? { f: STAIR_FACING[q.meta & 3], half: q.meta & 4 } : null; };
  const free = d => { const q = near(d); return !q || q.f !== f || q.half !== half; };
  const front = near(f), back = near(OPP[f]);
  if (front && front.half === half && axis(front.f) !== axis(f) && free(OPP[front.f])) return front.f === CCW[f] ? 'outer_left' : 'outer_right';
  if (back && back.half === half && axis(back.f) !== axis(f) && free(back.f)) return back.f === CCW[f] ? 'inner_left' : 'inner_right';
  return 'straight';
}

// ---------------------------------------------------------------- files
// the block entity of a framed block: the block it looks like, and whether it is lit
const framedTag = p => ({ id: ['string', 'framedblocks:framed_tile'],
  camo: ['compound', { type: ['string', 'framedblocks:block'], state: ['compound', { Name: ['string', p.id] }] }],
  glowing: ['byte', p.glow ? 1 : 0], intangible: ['byte', 0], reinforced: ['byte', 0],
  updated: ['byte', 0] });       // 0: FramedBlocks looks at the block again when it loads, and sets its light

// every block of a model with its state: calls fn(x, y, z, state index, palette entry) and gives the list of states
function eachState(model, fn) {
  const { W, L, H, vox, pal } = model, states = [], index = new Map();
  const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? null : pal[vox[x + W * (z + L * y)]] || null;
  const fixed = pal.map(p => !p || isFramed(p) || !['stairs', 'fence', 'pane', 'wall'].includes(kindOf(p.id)));   // the same wherever it stands
  const known = new Map();
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v) continue;
    let i = fixed[v] ? known.get(v) : undefined;
    if (i === undefined) {
      const s = blockState(pal[v], (dx, dy, dz) => at(x + dx, y + dy, z + dz)), k = stateText(s);
      i = index.get(k);
      if (i === undefined) { i = states.length; states.push(s); index.set(k, i); }
      if (fixed[v]) known.set(v, i);
    }
    fn(x, y, z, i, pal[v]);
  }
  return states;
}
export const stateText = s => s.name + (Object.keys(s.props).length ? `[${Object.keys(s.props).sort().map(k => `${k}=${s.props[k]}`).join(',')}]` : '');

// model: { W, L, H, vox (x + W*(z + L*y)), pal: [null, { id, meta, glow, shape, side, turn }] }
export function structureNBT(model) {
  const { W, L, H } = model, blocks = [], tag = new Map();
  const states = eachState(model, (x, y, z, i, p) => {
    const b = { pos: ['list', ['int', [x, y, z]]], state: ['int', i] };
    if (isFramed(p)) { if (!tag.has(p)) tag.set(p, ['compound', framedTag(p)]); b.nbt = tag.get(p); }
    blocks.push(b);
  });
  return nbtBytes('', {
    DataVersion: ['int', DATA_VERSION], size: ['list', ['int', [W, H, L]]],
    palette: ['list', ['compound', states.map(s => ({ Name: ['string', s.name], ...(Object.keys(s.props).length ? { Properties: ['compound', Object.fromEntries(Object.entries(s.props).map(([k, v]) => [k, ['string', v]]))] } : {}) }))]],
    blocks: ['list', ['compound', blocks]], entities: ['list', ['compound', []]],
  });
}

// Sponge schematic version 2. The offset makes WorldEdit's //paste put the north-west corner of the main floor in place
// of the block under the player's feet.
export function spongeNBT(model) {
  const { W, L, H } = model, cells = new Int32Array(W * L * H), tiles = [];
  const states = eachState(model, (x, y, z, i, p) => {
    cells[x + W * (z + L * y)] = i + 1;
    if (isFramed(p)) { const { id, ...rest } = framedTag(p); tiles.push({ Id: id, Pos: ['ints', [x, y, z]], ...rest }); }
  });
  const data = [];
  for (let v of cells) { while (v > 127) { data.push((v & 127) | 128); v >>= 7; } data.push(v); }
  const off = [0, -((model.floorY | 0) + 1), 0];
  return nbtBytes('Schematic', {
    Version: ['int', 2], DataVersion: ['int', DATA_VERSION], Width: ['short', W], Height: ['short', H], Length: ['short', L],
    Offset: ['ints', off], Metadata: ['compound', { WEOffsetX: ['int', off[0]], WEOffsetY: ['int', off[1]], WEOffsetZ: ['int', off[2]] }],
    PaletteMax: ['int', states.length + 1], Palette: ['compound', Object.fromEntries([['minecraft:air', ['int', 0]], ...states.map((s, i) => [stateText(s), ['int', i + 1]])])],
    BlockData: ['bytes', data], BlockEntities: ['list', ['compound', tiles]],
  });
}

export function setblockCommands(model, ox, oy, oz) {
  const rows = [], states = eachState(model, (x, y, z, i, p) => rows.push([x, y, z, i, p]));
  const text = states.map(stateText);
  return rows.map(([x, y, z, i, p]) => `setblock ${ox + x} ${oy + y} ${oz + z} ${text[i]}` +
    (isFramed(p) ? `{camo:{type:"framedblocks:block",state:{Name:"${p.id}"}},glowing:${p.glow ? 1 : 0}b,updated:0b}` : '') + ' replace');
}
