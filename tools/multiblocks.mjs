// Writes docs/multiblocks.json: the sizes of the pack's multiblock machines, for the machine outlines on the floor pads.
//
//   node tools/multiblocks.mjs MODS_DIR
//
// Immersive Engineering ships each of its machines as a structure file, which gives the size and the blocks it needs (the
// machine's tier is the latest of theirs). Mekanism builds its machines in code, so its fixed sizes are listed here.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { readNBT } from './lib/nbt.mjs';
import { solve, TIERS } from './tiers.mjs';

const dir = process.argv[2];
if (!dir) { console.error('node tools/multiblocks.mjs MODS_DIR'); process.exit(1); }
const { tier } = solve(), rows = [], title = s => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const add = (name, L, W, H, ids) => { const t = Math.max(...ids.map(i => tier.get(i) ?? TIERS.length)); rows.push([name, [L], [W], [H], TIERS[t] || '']); };
const jar = readdirSync(dir).find(f => /^ImmersiveEngineering/i.test(f));
const z = unzipSync(readFileSync(join(dir, jar)), { filter: f => /multiblocks?\/.*\.nbt$/.test(f.name) });
const SKIP = /\/(excavator|bucket_wheel|shelf)\.nbt$/, NAMES = { Arcfurnace: 'Arc Furnace', 'Excavator Full': 'Excavator' };
for (const [f, buf] of Object.entries(z)) {
  if (SKIP.test(f)) continue;
  const { size, palette } = readNBT(buf).value;
  const name = title(f.split('/').pop().replace('.nbt', ''));
  add(NAMES[name] || name, size[2], size[0], size[1], palette.map(p => p.Name).filter(n => n !== 'minecraft:air'));
}
add('Mekanism Thermal Evaporation Plant', 4, 4, 4, ['mekanism:thermal_evaporation_controller']);
add('Mekanism Fusion Reactor', 5, 5, 5, ['mekanismgenerators:fusion_reactor_controller']);
add('Mekanism Supercritical Phase Shifter', 7, 7, 7, ['mekanism:sps_casing']);
rows.sort((a, b) => a[0].localeCompare(b[0]));
writeFileSync(new URL('../docs/multiblocks.json', import.meta.url), JSON.stringify({ version: 'Project OneBlock 0.1.7', fields: ['name', 'L', 'W', 'H', 'tier'], rows }));
for (const r of rows) console.log(r.map(String).join('  '));
