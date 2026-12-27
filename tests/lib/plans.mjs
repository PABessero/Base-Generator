// What several tests build with: the catalogue as the page loads it, the page's own defaults and themes, and a fixed
// set of random plans.
import { readFileSync } from 'node:fs';
import { randomSettings } from '../../docs/js/randomize.js';
import { DEFAULT, presets, adoptSettings } from '../../docs/js/themes.js';
import { catalogFrom } from '../../docs/js/pipeline.js';

export const catalogJson = () => JSON.parse(readFileSync(new URL('../../docs/blocks.json', import.meta.url), 'utf8'));

// the page's defaults and themes, and adopt() as the page completes a plan
export function pageSettings(json = catalogJson()) {
  const cat = catalogFrom(json);
  return { DEFAULT, presets: () => presets(cat), adopt: obj => adoptSettings(obj, cat) };
}

export function lcg(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; }

// random plans with a random theme, facing and progress tier, so the catalogue, room accents, progress stand-ins
// and turning are all exercised; every fifth plan a castle or a cross, which random picks rarely give
export function mixedPlans(count, json = catalogJson()) {
  const themes = Object.keys(pageSettings(json).presets()).sort(), rand = lcg(20261218), plans = [];
  for (let i = 0; i < count; i++) {
    const S = randomSettings(rand, themes, i % 5 === 4 ? { style: ['castle', 'cross'][(i / 5 | 0) % 2] } : {});
    S.facing = i & 3;
    S.progress = i % 3 === 0 ? null : json.tiers[Math.floor(rand() * (json.tiers.length - 1))];
    plans.push(S);
  }
  return plans;
}
