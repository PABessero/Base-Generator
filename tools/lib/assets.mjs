// Reads block models and textures straight from the mod jars, the way the game's resource packs stack up.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { PNG } from 'pngjs';

// (some mods keep the assets for other mods' variants in a pack of their own inside the jar)
const PACK = /^compat_packs\/[^/]+\/(?=assets\/)/;
const WANTED = /^(compat_packs\/[^/]+\/)?assets\/[^/]+\/(blockstates|models|textures|lang)\//;
const rid = (s, ns = 'minecraft') => s.includes(':') ? s.split(':') : [ns, s];

// Every asset by its path in the jars. `from` keeps the jar a file came from, for the texture credits.
export function openAssets(clientJar, modsDir) {
  const files = new Map(), from = new Map(), names = {}, mods = new Map();
  const add = (bytes, jar) => {
    const z = unzipSync(bytes, { filter: f => WANTED.test(f.name) && (!f.name.includes('/lang/') || /en_us\.json$/i.test(f.name)) || /^META-INF\/(neoforge\.mods\.toml|jarjar\/.*\.jar)$/.test(f.name) });
    for (const [path, b] of Object.entries(z)) {
      const n = path.replace(PACK, '');
      if (n.endsWith('.jar')) { add(b, jar); continue; }
      if (n.endsWith('.toml')) { if (!mods.has(jar)) mods.set(jar, strFromU8(b)); continue; }
      if (n.includes('/lang/')) { try { Object.assign(names, parse(strFromU8(b))); } catch { /* a broken language file: skip it */ } continue; }
      if (!files.has(n)) { files.set(n, b); from.set(n, jar); }
    }
  };
  add(readFileSync(clientJar), 'minecraft');
  for (const f of readdirSync(modsDir).filter(f => f.endsWith('.jar')).sort()) add(readFileSync(join(modsDir, f)), f);
  return { files, from, names, mods };
}

// JSON as mods write it: with a byte order mark, comments or trailing commas now and then
export function parse(s) {
  s = s.replace(/^\uFEFF/, '');
  try { return JSON.parse(s); } catch { return JSON.parse(s.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1')); }
}

export class Models {
  constructor(assets) { this.a = assets; this.models = new Map(); this.images = new Map(); }
  json(path) { const b = this.a.files.get(path); if (!b) return null; try { return parse(strFromU8(b)); } catch { return null; } }

  // a model with its parents' textures and shape merged in
  model(ref, depth = 0) {
    if (this.models.has(ref)) return this.models.get(ref);
    const [ns, p] = rid(ref), j = depth < 20 ? this.json(`assets/${ns}/models/${p}.json`) : null;
    const out = j ? this.merge(j, depth) : null;
    this.models.set(ref, out);
    return out;
  }
  merge(j, depth = 0) {
    const up = typeof j.parent === 'string' ? this.model(j.parent, depth + 1) : null;
    const out = { textures: { ...(up?.textures || {}) }, elements: j.elements || up?.elements || null };
    for (const [k, v] of Object.entries(j.textures || {})) out.textures[k] = typeof v === 'string' ? v : v?.sprite ?? v?.texture;
    for (const kid of [j.model, j.base, j.base_model, ...Object.values(j.children || {})]) {
      const c = typeof kid === 'string' ? this.model(kid, depth + 1) : kid && typeof kid === 'object' ? this.merge(kid, depth + 1) : null;
      if (!c) continue;
      out.textures = { ...c.textures, ...out.textures };
      out.elements = out.elements || c.elements;
    }
    return out;
  }

  // the model of a block's default state
  ofBlock(id, def = {}) {
    const [ns, p] = rid(id), j = this.json(`assets/${ns}/blockstates/${p}.json`);
    if (!j) return null;
    let v = null;
    if (j.variants) {
      const fits = k => !k || k.split(',').every(t => { const [a, b] = t.split('='); return def[a] === undefined || String(def[a]) === b; });
      const k = Object.keys(j.variants).find(fits) ?? Object.keys(j.variants)[0];
      v = j.variants[k];
    } else if (j.multipart) v = j.multipart[0]?.apply;
    if (Array.isArray(v)) v = v[0];
    let m = v?.model ? typeof v.model === 'string' ? this.model(v.model) : this.merge(v.model) : v && typeof v === 'object' ? this.merge(v) : null;
    // connected textures: Athena keeps its own list in the blockstate file
    const ctm = j.ctm_textures;
    if ((!m || !Object.keys(m.textures).length) && ctm) m = { textures: { all: ctm.particle || ctm.center || ctm['1'] || Object.values(ctm)[0] }, elements: null };
    return m;
  }

  resolve(m, t) {
    for (let i = 0; i < 12 && typeof t === 'string'; i++) {
      if (t[0] === '#') { t = m.textures[t.slice(1)]; continue; }
      if (!t.includes(':') && !t.includes('/') && m.textures[t]) { t = m.textures[t]; continue; }
      return t.includes(':') ? t : `minecraft:${t}`;
    }
    return null;
  }

  // the textures drawn on one side ('north' or 'up'): [{ tex, tint }], bottom layer first
  side(m, dir) {
    if (!m) return [];
    if (m.elements?.length) {
      const vol = e => e.from.reduce((v, f, i) => v * Math.max(0.01, Math.abs(e.to[i] - f)), 1);
      const big = Math.max(...m.elements.map(vol)), out = [];
      for (const e of m.elements) {
        if (vol(e) < big * 0.98) continue;
        const f = e.faces?.[dir] || (big < 4000 && Object.values(e.faces || {})[0]);
        const tex = f && this.resolve(m, f.texture);
        if (tex) out.push({ tex, tint: f.tintindex ?? -1 });
      }
      if (out.length) return out;
    }
    const keys = dir === 'up' ? ['up', 'top', 'end', 'all', 'texture', 'side', 'particle'] : ['north', 'side', 'all', 'front', 'wall', 'pane', 'texture', 'end', 'top', 'particle'];
    for (const k of [...keys, ...Object.keys(m.textures)]) { const tex = m.textures[k] && this.resolve(m, m.textures[k]); if (tex && this.image(tex)) return [{ tex, tint: -1 }]; }
    return [];
  }

  // a texture as 16 x 16 RGBA: the first frame of an animation, the lone-block tile of a connected texture
  image(tex) {
    if (this.images.has(tex)) return this.images.get(tex);
    const [ns, p] = rid(tex), path = `assets/${ns}/textures/${p}.png`, b = this.a.files.get(path);
    let out = null;
    if (b) try {
      const raw = Buffer.from(b), end = raw.lastIndexOf('IEND');     // some files carry bytes after the image
      const png = PNG.sync.read(raw.subarray(0, end + 8)), meta = this.json(path + '.mcmeta') || {};
      let w = png.width, h = png.height, x0 = 0, y0 = 0;
      const fus = meta.fusion;
      if (fus && /connecting/.test(fus.type || '')) {
        const lay = fus.layout || 'full';
        if (lay === 'full' || lay === 'simple') { const n = lay === 'full' ? 8 : 4; w = w / n; h = h / n; } else w = h = Math.min(w, h);
      } else if (meta.animation || h > w) {
        const an = meta.animation || {}, fr = an.frames?.[0];
        w = an.width || Math.min(w, h); h = an.height || w;
        const n = (typeof fr === 'object' ? fr?.index : fr) || 0, per = Math.max(1, Math.floor(png.width / w));
        x0 = (n % per) * w; y0 = Math.floor(n / per) * h;
      }
      if (w >= 1 && h >= 1 && x0 + w <= png.width && y0 + h <= png.height) out = scale16(png, x0, y0, Math.floor(w), Math.floor(h));
    } catch { /* not a readable PNG: the block goes without a texture */ }
    this.images.set(tex, out);
    return out;
  }
}

function scale16(png, x0, y0, w, h) {
  const out = new Uint8Array(1024);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const ax = Math.floor(x * w / 16), bx = Math.max(ax + 1, Math.floor((x + 1) * w / 16)), ay = Math.floor(y * h / 16), by = Math.max(ay + 1, Math.floor((y + 1) * h / 16));
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let v = ay; v < by; v++) for (let u = ax; u < bx; u++) {
      const i = ((y0 + v) * png.width + x0 + u) * 4, al = png.data[i + 3];
      r += png.data[i] * al; g += png.data[i + 1] * al; b += png.data[i + 2] * al; a += al; n++;
    }
    const o = (y * 16 + x) * 4;
    if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; }
    out[o + 3] = a / n;
  }
  return out;
}
