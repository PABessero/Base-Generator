// Reads gzipped NBT into plain objects (lists and arrays as arrays, compounds as objects), for the tools and the tests.
import { gunzipSync } from 'node:zlib';

export function readNBT(buf) {
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = gunzipSync(buf);
  const b = Buffer.from(buf.buffer, buf.byteOffset, buf.length);
  let o = 0;
  const str = () => { const n = b.readUInt16BE(o); o += 2 + n; return b.toString('utf8', o - n, o); };
  const list = (n, f) => Array.from({ length: n }, f);
  const read = t => {
    switch (t) {
      case 1: return b.readInt8(o++);
      case 2: o += 2; return b.readInt16BE(o - 2);
      case 3: o += 4; return b.readInt32BE(o - 4);
      case 4: o += 8; return b.readBigInt64BE(o - 8);
      case 5: o += 4; return b.readFloatBE(o - 4);
      case 6: o += 8; return b.readDoubleBE(o - 8);
      case 7: { const n = read(3); o += n; return b.subarray(o - n, o); }
      case 8: return str();
      case 9: { const e = b[o++]; return list(read(3), () => read(e)); }
      case 10: { const c = {}; for (;;) { const e = b[o++]; if (!e) return c; const k = str(); c[k] = read(e); } }
      case 11: return list(read(3), () => read(3));
      case 12: return list(read(3), () => read(4));
      default: throw new Error(`NBT tag ${t} at ${o}`);
    }
  };
  const t = b[o++]; const name = str();
  return { name, value: read(t) };
}
