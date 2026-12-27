// The tier wheel: an open round platform with a wedge for each OneBlock tier, in the pattern of the pack's quest book.
// From the outside in: a rim in the tiers' colours, the wedges with their 5×5 OneBlock spaces, a ring line, each tier's
// machine floor fading to dark, a second ring line, and the power area with four large plots round a heart.
// It is one layer of floor with a railing, not a building, so it is laid out and built here instead of in layout.js and
// build.js; pipeline.js compute() comes here for it. computeWheel gives the same { plan, model, pal } as a building.
import { OUT, FLOOR } from './layout.js';
import { blockInfo, paletteInfo } from './pipeline.js';
import { roomKey } from './plans.js';
import { canMake, nearest } from './colour.js';

export const TIERS = 16;
export const PAD = 5;                      // a full-size OneBlock structure is 5 × 5
// each tier's colour in the pack (projectoneblock's tier files), and the block it is built in
export const TIER_COLOURS = [
  ['7cb342', 'dyenamics:conifer_concrete'], ['a1887f', 'dyenamics:peach_terracotta'], ['607d8b', 'immersiveengineering:sheetmetal_colored_light_blue'],
  ['c62828', 'minecraft:red_concrete'], ['26c6da', 'excessive_utilities:colored_stone_cyan'], ['ffb300', 'minecraft:yellow_concrete'],
  ['7e57c2', 'minecraft:amethyst_block'], ['6d4c41', 'minecraft:brown_concrete'], ['f9a825', 'minecraft:honeycomb_block'],
  ['8e24aa', 'minecraft:purple_concrete'], ['4fc3f7', 'dyenamics:icy_blue_concrete'], ['ff7043', 'minecraft:orange_concrete'],
  ['d32f2f', 'dyenamics:rose_terracotta'], ['ab47bc', 'minecraft:magenta_concrete'], ['ffd54f', 'minecraft:yellow_wool'], ['e0e0e0', 'minecraft:white_concrete'],
];
// the quest book's dark and white and a plain railing, for the Quest book colours
const QUEST = { dark: 'minecraft:black_concrete', floor: 'minecraft:gray_concrete', line: 'minecraft:white_concrete', rail: 'minecraft:iron_bars' };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const opts = S => ({
  pads: clamp(S.wheelPads | 0, 1, 8), machines: clamp(S.wheelMachines | 0, 5, 30), power: clamp(S.wheelPower | 0, 41, 141) >> 1,
});

// ---------------------------------------------------------------- the plan
// the tier whose wedge holds the direction (dx, dz) from the centre: T0 starts at north, then clockwise
const tierAt = (dx, dz) => { const a = Math.atan2(dx, -dz); return Math.floor((a < 0 ? a + 2 * Math.PI : a) / (2 * Math.PI) * TIERS + 1e-9) % TIERS; };
// how far a cell is from the nearest of the 16 lines between the wedges
const RAYS = Array.from({ length: TIERS }, (_, i) => { const a = i * 2 * Math.PI / TIERS; return [Math.sin(a), -Math.cos(a)]; });
const lineDist = (dx, dz) => Math.min(...RAYS.map(([x, z]) => dx * x + dz * z > 0 ? Math.abs(dx * z - dz * x) : Infinity));

// n spaces of 5 × 5 in wedge t between the radii r0 and r1: each with its ring of floor inside the wedge and at
// least 3 blocks from the next one, for a breaker, a collector and a way through. null when they don't all fit.
// margin: how far the rings stay from the lines between wedges; apart: the least distance between the centres.
function fitPads(t, n, r0, r1, margin = 1.5, apart = PAD + 3) {
  const h = (PAD >> 1) + 1, at = [];
  const inside = (x, z) => { const r = Math.hypot(x, z); return r >= r0 && r <= r1 && tierAt(x, z) === t && lineDist(x, z) >= margin; };
  // (a wedge is convex but for its inner arc, which bulges into it: the ring's whole outline is checked)
  const fits = (x, z) => { for (let k = -h; k <= h; k++) if (!inside(x + k, z - h) || !inside(x + k, z + h) || !inside(x - h, z + k) || !inside(x + h, z + k)) return false; return true; };
  const R = Math.ceil(r1);
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (inside(x, z) && fits(x, z)) at.push([x, z]);
  const a = (t + 0.5) * 2 * Math.PI / TIERS, along = p => p[0] * Math.sin(a) - p[1] * Math.cos(a), across = p => p[0] * Math.cos(a) + p[1] * Math.sin(a);
  // packed from each side and end in turn; the first way that fits them all is taken
  const orders = [p => along(p) + Math.abs(across(p)) / 50, p => -along(p) + Math.abs(across(p)) / 50, p => across(p) + along(p) / 50, p => across(p) - along(p) / 50, p => -across(p) + along(p) / 50, p => -across(p) - along(p) / 50, p => p[0] + p[1] / 50, p => p[1] + p[0] / 50, p => -p[0] - p[1] / 50, p => -p[1] - p[0] / 50];
  for (const f of orders) {
    const out = [];
    for (const [x, z] of at.map(p => [p, f(p)]).sort((p, q) => p[1] - q[1]).map(p => p[0])) {
      if (out.some(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - z)) < apart)) continue;
      out.push([x, z]);
      if (out.length === n) return out;
    }
  }
  return null;
}

// the wheel's sizes and where its spaces are, from its settings: radii from the centre, the 5×5 spaces by tier
// (their centres) and the four power plots. The outer wedges are as deep as the spaces asked for need.
const plans = new Map();                   // the last few plans worked out, by their settings
export function wheelPlan(S) {
  const o = opts(S), key = `${o.pads}|${o.machines}|${o.power}`;
  if (!plans.has(key)) {
    if (plans.size >= 8) plans.clear();
    plans.set(key, layOut(o));
  }
  return plans.get(key);
}
function layOut(o) {
  const power = o.power, machines0 = power + 3, machines1 = machines0 + o.machines, wedge0 = machines1 + 4;
  // wedges 2 and 3 are wedges 1 and 0 mirrored on the diagonal, and each further quarter is a quarter turn on
  let wedge1 = wedge0 + PAD + 2, two = null;
  for (; !two; wedge1++) { const a = fitPads(0, o.pads, wedge0, wedge1), b = a && fitPads(1, o.pads, wedge0, wedge1); if (b) two = [a, b]; }
  wedge1--;
  // in that depth, spread out as evenly as they go: away from the wedge's edges first, then from each other
  two = [0, 1].map(t => {
    const tries = [];
    for (let e = 0; e <= 6; e++) for (let a = 0; a <= 8; a++) if (e || a) tries.push([e, a, e + 1.2 * a]);
    for (const [e, a] of tries.sort((p, q) => q[2] - p[2])) {
      const l = fitPads(t, o.pads, wedge0 + e / 4, wedge1 - e / 4, 1.5 + e / 2, PAD + 3 + a);
      if (l) return l;
    }
    return two[t];
  });
  const quarter = [two[0], two[1], ...[two[1], two[0]].map(l => l.map(([x, z]) => [-z, -x]))], pads = [];
  for (let q = 0; q < 4; q++) for (const l of quarter) pads.push(l.map(p => { let [x, z] = p; for (let k = 0; k < q; k++) [x, z] = [-z, x]; return [x, z]; }));
  const radius = wedge1 + 4, off = 6;      // the plots stand clear of the heart in the middle
  const side = Math.floor((power - 1) / Math.SQRT2) - off;
  const plots = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([sx, sz]) => ({ x: sx > 0 ? off : 1 - off - side, z: sz > 0 ? off : 1 - off - side, side }));
  return { ...o, power, machines0, machines1, wedge0, wedge1, radius, size: 2 * radius + 1, pads, plots };
}

// what each cell is made of: one of the parts below, or a tier's colour (100 + the tier)
const P = { none: 0, dark: 1, floor: 2, line: 3, light: 4, heart: 5 };
const TIER = 100;
const HEART = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function pattern(w) {
  const { size: N, radius: R, power, machines0, machines1, wedge0, wedge1 } = w, cell = new Uint8Array(N * N);
  const put = (x, z, p) => { cell[x + R + (z + R) * N] = p; };
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
    const r = Math.hypot(x, z);
    if (r > R + 0.35) continue;
    const t = tierAt(x, z), a = (Math.atan2(x, -z) + 2 * Math.PI) % (2 * Math.PI), split = r > power && lineDist(x, z) < 0.75;
    let p;
    if (r > R - 1.6) p = lineDist(x, z) < 0.75 ? P.dark : TIER + t;                                                       // the rim
    else if (r > wedge1 + 0.5) p = P.dark;
    else if (r >= wedge0 - 0.5) p = split ? P.dark : TIER + t;                           // the wedges
    else if (r > machines1 + 0.5) p = r > machines1 + 1.5 && r <= machines1 + 2.5 ? P.line : P.dark;
    else if (r >= machines0 - 0.5) {                                                     // the machine floors, fading inwards
      const k = (r - machines0) / Math.max(1, machines1 - machines0);
      p = split ? P.dark : BAYER[(x & 3) + 4 * (z & 3)] < 2 + 13 * k ? TIER + t : P.floor;
    } else if (r > power + 0.5) p = r > power + 1.5 ? P.dark : P.line;
    else {                                                                               // the power area, with dashed circles
      const dash = f => Math.abs(r - power * f) < 0.5 && Math.floor(a / (2 * Math.PI) * 48) % 2 === 0;
      p = Math.abs(r - 6) < 0.5 ? (lineDist(x, z) < 0.6 ? P.dark : TIER + t) : dash(0.86) || dash(0.52) ? P.floor : P.dark;   // (and a ring of the tiers' colours round the heart)
    }
    put(x, z, p);
  }
  // the outline of each 5×5 space: dark inside, white corners round it with a light on each
  const h = (PAD >> 1) + 1;
  for (const l of w.pads) for (const [x, z] of l) for (let v = -h; v <= h; v++) for (let u = -h; u <= h; u++) {
    const edge = Math.max(Math.abs(u), Math.abs(v)) === h, least = Math.min(Math.abs(u), Math.abs(v));
    put(x + u, z + v, !edge ? P.floor : least === h ? P.light : least === h - 1 ? P.line : P.dark);
  }
  // the power plots: a floor of their own, corners marked the same way
  for (const { x, z, side } of w.plots) for (let v = -1; v <= side; v++) for (let u = -1; u <= side; u++) {
    const eu = u < 0 || u === side, ev = v < 0 || v === side, d = Math.min(u + 1, side - u) + Math.min(v + 1, side - v);
    put(x + u, z + v, !eu && !ev ? P.floor : eu && ev ? P.light : d < 4 ? P.line : P.dark);
  }
  // a diamond on both ring lines in the middle of each wedge, with a light at its centre
  for (const r of [machines1 + 2, power + 1]) for (let t = 0; t < TIERS; t++) {
    const b = (t + 0.5) * 2 * Math.PI / TIERS, x = Math.round(r * Math.sin(b)), z = Math.round(-r * Math.cos(b));
    for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + u, z + v, u || v ? TIER + t : P.light);
  }
  HEART.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'X') put(i - 4, j - 4, P.heart); }));
  return cell;
}

// The wheel as the floor of a room (its floor design 'wheel'): what the cell (x, z) from the room's middle is made of,
// in a circle of radius R, or null outside it. A tier's number, or 'dark', 'floor', 'line', 'light' or 'heart'. In the
// quest book's proportions: rim, wedges, ring line, a thinner band fading inwards, ring line, dark middle, heart.
export function wheelFloor(x, z, R) {
  const r = Math.hypot(x, z), at = f => Math.round(R * f), ring1 = at(0.68), ring0 = at(0.5);
  if (r > R) return null;
  const t = tierAt(x, z), split = lineDist(x, z) < 0.75;
  if (R >= 14) {
    const hx = Math.round(x) + 4, hz = Math.round(z) + 4;
    if (HEART[hz]?.[hx] === 'X') return 'heart';
    if (Math.abs(r - 6) < 0.5) return lineDist(x, z) < 0.6 ? 'dark' : t;
  }
  // a light in the middle of each wedge on both ring lines, in a diamond of the tier's colour
  for (const q of [ring1, ring0]) {
    const b = (t + 0.5) * 2 * Math.PI / TIERS, d = Math.abs(Math.round(x) - Math.round(q * Math.sin(b))) + Math.abs(Math.round(z) + Math.round(q * Math.cos(b)));
    if (d < 2) return d ? t : 'light';
  }
  if (r > R - 1.5) return split ? 'dark' : t;
  if (r > R - 2.9) return 'dark';
  if (r > ring1 + 1.5) return split ? 'dark' : t;
  if (Math.abs(r - ring1) <= 1.5) return Math.abs(r - ring1) < 0.7 ? 'line' : 'dark';
  if (r > ring0 + 0.5) return split ? 'dark' : BAYER[(Math.round(x) & 3) + 4 * (Math.round(z) & 3)] < 3 + 12 * (r - ring0) / Math.max(1, ring1 - ring0) ? t : 'floor';
  if (r > ring0 - 0.8) return 'line';
  const a = (Math.atan2(x, -z) + 2 * Math.PI) % (2 * Math.PI);
  return Math.abs(r - ring0 * 0.8) < 0.5 && Math.floor(a / (2 * Math.PI) * 32) % 2 === 0 ? 'floor' : 'dark';
}
// the blocks of a wheel floor, by what wheelFloor gives; those past the player's progress as the nearest they can make
export function wheelBlocks(cat) {
  const make = (id, hex) => { const row = blockInfo(cat, { id, meta: 0 }); return canMake(row) ? row : nearest(hex || row.color, cat.rows, 1)[0]?.row || row; };
  return { ...TIER_COLOURS.map(([hex, id]) => make(id, hex)), dark: make(QUEST.dark), floor: make(QUEST.floor), line: make(QUEST.line), heart: make(QUEST.line) };
}

// ---------------------------------------------------------------- the build
export function computeWheel(S, cat) {
  const w = wheelPlan(S), { size: N, radius: R } = w, NN = N * N, cell = pattern(w), pal = paletteInfo(S, cat);
  const info = id => blockInfo(cat, { id, meta: 0 });
  // a block past the player's progress gives way to the nearest colour they can make
  const make = (row, hex) => canMake(row) ? row : nearest(hex || row.color, cat.rows, 1)[0]?.row || row;
  // rooms: one for each tier (its wedge and its machine floor) and one for the power area; the lines between are ways
  const spaces = [...Array(TIERS).keys()].map(t => ({ name: cat.tiers[t] || `T${t}`, kind: 'room' }));
  spaces.push({ name: 'Power', kind: 'room' }, { name: 'Walkways', kind: 'corridor' });
  spaces.forEach((s, id) => { s.id = id; s.origName = s.name; s.area = 0; s.box = null; s.name = S.roomNames?.[roomKey(0, s.name)] || s.name; });
  const type = new Uint8Array(NN).fill(OUT), sid = new Int16Array(NN).fill(-1);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = x + z * N;
    if (!cell[i]) continue;
    const dx = x - R, dz = z - R, r = Math.hypot(dx, dz);
    type[i] = FLOOR;
    const way = r > w.power + 0.5 && (lineDist(dx, dz) < 0.75 || r > w.wedge1 + 0.5 || r < w.machines0 - 0.5 || (r > w.machines1 + 0.5 && r < w.wedge0 - 0.5));
    const s = spaces[sid[i] = r <= w.power + 0.5 ? TIERS : way ? TIERS + 1 : tierAt(dx, dz)], b = s.box;
    s.area++;
    s.box = b ? { x0: Math.min(b.x0, x), z0: Math.min(b.z0, z), x1: Math.max(b.x1, x), z1: Math.max(b.z1, z) } : { x0: x, z0: z, x1: x, z1: z };
  }
  const lay = { W: N, L: N, plot: [N, N], type, sid, spaces, doors: [], entrances: [], courts: [], unreachable: [], warnings: [], noHalls: false, wheel: w };

  // each tier's colour: the one chosen for it under Rooms, else its own, or the theme's accent with one accent for all
  const accs = spaces.map((s, t) => {
    if (s.kind === 'corridor') return null;
    const own = S.roomOverrides?.[roomKey(0, s.name)]?.accent, row = t < TIERS && S.perRoom ? make(info(TIER_COLOURS[t][1]), TIER_COLOURS[t][0]) : null;
    return { accent: own || (row ? { id: row.id, meta: row.meta | 0 } : t < TIERS ? null : { id: QUEST.line, meta: 0 }), bar: null, floor: null };
  });
  const quest = S.wheelColours !== 'theme';
  const part = {
    [P.dark]: quest ? make(info(QUEST.dark)) : pal.base, [P.floor]: quest ? make(info(QUEST.floor)) : pal.floor, [P.line]: quest ? make(info(QUEST.line)) : pal.aisle,
    [P.heart]: blockInfo(cat, accs[TIERS].accent),
  };
  part[P.light] = S.floorLights && !S.noLights && pal.light ? pal.light : part[P.line];
  for (let t = 0; t < TIERS; t++) part[TIER + t] = accs[t].accent ? blockInfo(cat, accs[t].accent) : pal.accent;

  const palette = [null], key = new Map();
  const ref = r => {
    const glow = !!r.glow && !S.noLights, k = `${r.id}|${r.meta | 0}|${glow}`;
    if (!key.has(k)) { key.set(k, palette.length); palette.push({ id: r.id, meta: r.meta | 0, glow, label: !glow && r.glow ? r.label.replace(/^Glowing /, '') : r.label, color: r.color, light: r.light | 0, flags: r.flags | 0, tile: r.tile ?? -1, top: r.top ?? -1, tier: r.tier ?? 0 }); }
    return key.get(k);
  };
  const H = 2, vox = new Uint16Array(NN * H);
  const bars = info(QUEST.rail), rail = S.wheelRail && (quest && canMake(bars) ? bars : pal.rail || pal.glass);
  const open = { N: (x, z) => z < 0 && Math.abs(x) <= 2, S: (x, z) => z > 0 && Math.abs(x) <= 2, W: (x, z) => x < 0 && Math.abs(z) <= 2, E: (x, z) => x > 0 && Math.abs(z) <= 2 };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = x + z * N;
    if (!cell[i]) continue;
    vox[i] = ref(part[cell[i]]);
    let edge = false;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (x + u < 0 || z + v < 0 || x + u >= N || z + v >= N || !cell[i + u + v * N]) edge = true;
    if (rail && edge && !(S.entrances || []).some(d => open[d](x - R, z - R))) vox[i + NN] = ref(rail);
  }
  const model = {
    W: N, L: N, H, vox, pal: palette, floorY: 0, storeys: [{ k: 0, y: 0, top: true, h: 1, lay }], services: [], sub: null, warnings: [], ladders: [], unjoined: [], pads: [], supports: [], pillarSpots: [],
    earth: null, moat: null, stairs: [], outdoor: null, poles: 0, poleSpots: [], groundLights: 0, crest: null, sym: [], water: null, causeway: null, subY: 0, crypts: [], wedges: [], seams: [], wheel: w,
  };
  model.counts = new Uint32Array(palette.length);
  for (const v of vox) model.counts[v]++;
  return { plan: { lays: [lay], accs: [accs], accInfo: [], noWell: false, atriumCut: false }, model, pal, stats: null };
}

// the wheel's sizes in words, for the note under its settings
export function wheelText(S) {
  const w = wheelPlan(S), side = w.plots[0].side, n = Math.floor(Math.PI * ((w.machines1 + 0.5) ** 2 - (w.machines0 - 0.5) ** 2) / TIERS);
  return `${w.size} blocks across. Each tier has ${w.pads[0].length} OneBlock space${w.pads[0].length > 1 ? 's' : ''} of 5 × 5, at least 3 blocks apart, and about ${n} blocks of machine floor. The middle has four power plots of ${side} × ${side}.`;
}
