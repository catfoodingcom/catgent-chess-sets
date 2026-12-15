// Check a built set: node check.mjs <set-id>. Exit 0 = ready to preview and share.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROLES, SIDES, HEIGHTS, MAX_WIDTH, MAX_KB, MAX_TRIANGLES, readSet } from './lib/spec.mjs';

const id = process.argv[2];
if (!id) { console.error('Usage: node check.mjs <set-id>'); process.exit(2); }
let failed = 0;
const fail = (msg) => { failed++; console.log(`  ✗ ${msg}`); };
try { readSet(id); console.log('✓ set.json'); } catch (e) { console.log(`✗ ${e.message}`); process.exit(1); }

const dir = path.resolve('out', id);
const looks = {}; // side → signature → role, to catch two roles that look the same
for (const side of SIDES) for (const role of ROLES) {
  const name = `${side}-${role}.glb`;
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) { console.log(`✗ ${name} missing: run node build.mjs ${id}`); failed++; continue; }
  const buf = fs.readFileSync(file);
  const before = failed;
  console.log(`${name}`);
  if (buf.byteLength / 1024 > MAX_KB) fail(`${(buf.byteLength / 1024).toFixed(0)} KB; keep it under ${MAX_KB} KB (fewer segments on curves)`);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, new DataView(ab).getUint32(12, true))));
  if (json.textures?.length || json.images?.length) fail('uses textures or images; use plain materials (colours) only');
  if (json.extensionsRequired?.length) fail(`needs extensions ${json.extensionsRequired.join(', ')}`);
  const gltf = await new GLTFLoader().parseAsync(ab, '');
  const b = new T.Box3().setFromObject(gltf.scene);
  const size = b.getSize(new T.Vector3());
  let tris = 0;
  gltf.scene.traverse((o) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3; });
  if (Math.abs(size.y - HEIGHTS[role]) > 0.01) fail(`height ${size.y.toFixed(3)}, should be ${HEIGHTS[role]}`);
  if (Math.abs(b.min.y) > 0.005) fail('should stand on y = 0');
  if (Math.abs((b.min.x + b.max.x) / 2) > 0.01 || Math.abs((b.min.z + b.max.z) / 2) > 0.01) fail('should be centred on x and z');
  if (Math.max(size.x, size.z) > MAX_WIDTH) fail(`${Math.max(size.x, size.z).toFixed(2)} wide; at most ${MAX_WIDTH}, so it fits its square on the board`);
  if (tris > MAX_TRIANGLES) fail(`${tris} triangles; keep it under ${MAX_TRIANGLES}`);
  const sig = `${tris}|${(size.x / size.y).toFixed(2)}|${(size.z / size.y).toFixed(2)}`;
  looks[side] ??= {};
  if (looks[side][sig]) fail(`looks the same as the ${looks[side][sig]}; every role needs its own look`);
  else looks[side][sig] = role;
  if (failed === before) console.log(`  ✓ ${(buf.byteLength / 1024).toFixed(0)} KB, ${tris} triangles, ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`);
}
console.log(failed ? `\n${failed} problem(s). Fix them, build again, check again.` : `\nAll 12 pieces pass. Preview: npm run preview`);
process.exit(failed ? 1 : 0);
