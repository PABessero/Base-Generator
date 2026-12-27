// The ready-made layouts (docs/layouts), opened by a link such as #layout=square-ring, and the pad size of a single
// room, which they use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { catalogJson, pageSettings } from './lib/plans.mjs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { problems } from '../docs/js/check.js';
import { PLAN_KEYS } from '../docs/js/themes.js';
import { FLOOR, WALL } from '../docs/js/layout.js';
import { TIER_COLOURS } from '../docs/js/wheel.js';
import { materials, needTier } from '../docs/js/parts.js';
import { setRoomFloor, setRoomHeight, roomRows } from '../docs/js/rooms.js';

const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
const dir = new URL('../docs/layouts/', import.meta.url);
const open = name => JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
// the pads of a room on the ground floor
const padsOf = (r, s) => r.model.pads.filter(p => r.plan.lays[0].sid[p.x + p.z * r.model.W] === s.id);

test('ready-made layouts: each opens as the page opens it and passes every check', () => {
  const files = readdirSync(dir).filter(f => f.endsWith('.json'));
  assert.ok(files.length);
  for (const f of files) {
    const plan = open(f), keys = PLAN_KEYS();
    assert.deepEqual(Object.keys(plan).filter(k => !keys.includes(k)), [], f);
    const S = adopt(plan), r = compute(S, cat);
    assert.deepEqual(problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric }), [], f);
    assert.ok(materials(r.model).every(([b]) => needTier(cat, b) <= 2), f);
  }
});

test('square ring: every tier has a room with four 5 × 5 spaces or more and 90 blocks of straight wall, and each corner a power room with a 19 × 19 pad', () => {
  const r = compute(adopt(open('square-ring.json')), cat), m = r.model, l = r.plan.lays[0], { W, L } = l;
  const T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? 0 : l.type[x + z * W];
  let last = -1;
  for (const name of cat.tiers.slice(0, 16)) {
    const s = l.spaces.find(q => q.name === name), b = s.box, inside = (x, z) => T(x, z) === FLOOR && l.sid[x + z * W] === s.id;
    assert.ok(b.x1 - b.x0 >= 24 && b.z1 - b.z0 >= 24, name);
    const pads = padsOf(r, s);
    assert.ok(pads.length >= 4 && pads.every(p => p.w === 5 && p.l === 5), `${name}: ${pads.length} pads`);
    let wall = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let a = dx ? b.x0 : b.z0; a <= (dx ? b.x1 : b.z1); a++) for (let c = dx ? b.z0 : b.x0, run = 0; c <= (dx ? b.z1 : b.x1) + 1; c++) {
      const [x, z] = dx ? [a, c] : [c, a];
      if (inside(x, z) && T(x + dx, z + dz) === WALL) run++;
      else { if (run >= 5) wall += run; run = 0; }
    }
    assert.ok(wall >= 90, `${name}: ${wall} blocks of wall`);
    const turn = (Math.atan2(b.x0 + b.x1 - W + 1, -(b.z0 + b.z1 - L + 1)) + 2 * Math.PI) % (2 * Math.PI);
    assert.ok(turn > last, `${name} follows clockwise`);
    last = turn;
  }
  const rooms = l.spaces.filter(q => q.name.startsWith('Power '));
  assert.equal(new Set(rooms.map(q => `${q.box.x0 < 5 ? 'W' : q.box.x1 >= W - 5 ? 'E' : ''}${q.box.z0 < 5 ? 'N' : q.box.z1 >= L - 5 ? 'S' : ''}`).filter(c => c.length === 2)).size, 4);
  assert.equal(rooms.length, 4);
  for (const q of rooms) {
    const [p, ...more] = padsOf(r, q);
    assert.equal(more.length, 0);
    assert.deepEqual([p.w, p.l], [19, 19]);
    for (let y = 1; y <= 18; y++) for (let z = p.z; z < p.z + p.l; z++) for (let x = p.x; x < p.x + p.w; x++) assert.ok(!m.vox[x + W * (z + L * (p.y + y))], 'clear above the pad');
  }
});

test('tier wheel floor: every tier\'s colour in its own wedge, clockwise from the north, and nothing standing on it', () => {
  const r = compute(adopt(open('square-ring.json')), cat), m = r.model, l = r.plan.lays[0], s = l.spaces.find(q => q.name === 'Tier wheel'), b = s.box;
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, R = (b.x1 - b.x0) / 2, y = r.model.pads[0].y;
  assert.equal(R, 32);
  TIER_COLOURS.forEach(([, id], t) => {
    const a = (t + 0.5) * Math.PI / 8, x = Math.round(cx + 0.82 * R * Math.sin(a)), z = Math.round(cz - 0.82 * R * Math.cos(a));
    assert.equal(m.pal[m.vox[x + m.W * (z + m.L * y)]].id, id, cat.tiers[t]);
  });
  for (let z = b.z0 + 1; z < b.z1; z++) for (let x = b.x0 + 1; x < b.x1; x++) assert.ok(!m.vox[x + m.W * (z + m.L * (y + 1))], 'clear floor');
});

test('a room\'s own ceiling height raises that room only, and blank goes back to the building\'s', () => {
  const S = adopt({ style: 'grid', rooms: 4, width: 72, length: 72 }), r0 = compute(S, cat), s = r0.plan.lays[0].spaces.find(q => q.kind === 'room' && q.area);
  const h0 = r0.model.H, base = Math.max(S.roomH, S.hubH);
  setRoomHeight(S, 0, s.name, base + 5);
  const r = compute(S, cat);
  assert.equal(r.model.H, h0 + 5);
  assert.deepEqual(problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric }), []);
  const row = roomRows(S, r.plan)[0].rooms.find(q => q.name === s.name);
  assert.deepEqual([row.height, row.tall], [base + 5, true]);
  setRoomHeight(S, 0, s.name, '');
  assert.deepEqual(S.roomOverrides, {});
});

test('a floor design set for one room, with its own pad size, is the one built there', () => {
  const S = adopt({ style: 'grid', rooms: 4, width: 72, length: 72, floorStyle: 'plain' }), rooms = compute(S, cat).plan.lays[0].spaces.filter(s => s.kind === 'room' && s.area);
  assert.equal(compute(S, cat).model.pads.length, 0);
  setRoomFloor(S, 0, rooms[0].name, 'pads:3');
  const r = compute(S, cat);
  assert.ok(r.model.pads.length > 1);
  assert.equal(padsOf(r, rooms[0]).length, r.model.pads.length);
  assert.ok(r.model.pads.every(p => p.w <= 4 && p.l <= 4));
});
