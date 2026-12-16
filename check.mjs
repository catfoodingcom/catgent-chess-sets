// Check a built set: node check.mjs <set-id>. Exit 0 = ready to preview and share.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROLES, SIDES, HEIGHTS, MAX_WIDTH, MAX_KB, MAX_SET_BYTES, MAX_TRIANGLES, readSet } from './lib/spec.mjs';

const id = process.argv[2];
if (!id) { console.error('Usage: node check.mjs <set-id>'); process.exit(2); }
let failed = 0;
const fail = (msg) => { failed++; console.log(`  ✗ ${msg}`); };
try { readSet(id); console.log('✓ set.json'); } catch (e) { console.log(`✗ ${e.message}`); process.exit(1); }

const dir = path.resolve('out', id);
const looks = {}; // side → rough signature → role: a hint that two roles may look alike, not a test of how they look
let total = 0, warnings = 0;
const warn = (msg) => { warnings++; console.log(`  ⚠ ${msg}`); };

// Check the actual numbers in the file, not the bounds it claims: every coordinate a real number,
// every triangle pointing at real corners, normals of length 1. Returns the true bounds.
function geometryProblems(scene) {
  const box = new T.Box3(), v = new T.Vector3();
  let tris = 0;
  const problems = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    if (!pos) return problems.push(`"${o.name}" has no positions`);
    if (!o.matrixWorld.elements.every(Number.isFinite)) return problems.push(`"${o.name}" has a position, turn or scale that isn't a number`);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) return problems.push(`"${o.name}" has a corner that isn't a number`);
      v.applyMatrix4(o.matrixWorld);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) return problems.push(`"${o.name}" ends up somewhere that isn't a number (a huge scale?)`);
      box.expandByPoint(v);
    }
    if (nor) for (let i = 0; i < nor.count; i++) {
      v.fromBufferAttribute(nor, i);
      const l = v.length();
      if (!Number.isFinite(l) || Math.abs(l - 1) > 0.05) return problems.push(`"${o.name}" has a broken normal`);
    }
    const idx = g.index;
    if (idx) {
      if (idx.count % 3) problems.push(`"${o.name}": index count isn't a multiple of 3`);
      for (let i = 0; i < idx.count; i++) { const k = idx.getX(i); if (!Number.isInteger(k) || k < 0 || k >= pos.count) return problems.push(`"${o.name}" has a triangle pointing past its corners`); }
      tris += Math.floor(idx.count / 3);
    } else tris += Math.floor(pos.count / 3);
  });
  return { box, tris, problems };
}
for (const side of SIDES) for (const role of ROLES) {
  const name = `${side}-${role}.glb`;
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) { console.log(`✗ ${name} missing: run node build.mjs ${id}`); failed++; continue; }
  const buf = fs.readFileSync(file);
  total += buf.byteLength;
  const before = failed;
  console.log(`${name}`);
  if (buf.byteLength / 1024 > MAX_KB) fail(`${(buf.byteLength / 1024).toFixed(0)} KB; keep it under ${MAX_KB} KB (fewer segments on curves)`);
  let gltf, json;
  try {
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    if (ab.byteLength < 20 || new DataView(ab).getUint32(0, true) !== 0x46546c67) throw Error('not a GLB file');
    json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, new DataView(ab).getUint32(12, true))));
    gltf = await new GLTFLoader().parseAsync(ab, '');
  } catch (e) { fail(`can't read it (${e.message}); build it again`); continue; }
  if (json.textures?.length || json.images?.length) fail('uses textures or images; use plain materials (colours) only');
  if (json.extensionsRequired?.length) fail(`needs extensions ${json.extensionsRequired.join(', ')}`);
  const { box: b, tris, problems } = geometryProblems(gltf.scene);
  for (const p of problems) fail(p);
  if (problems.length) continue;
  const size = b.getSize(new T.Vector3());
  if (b.isEmpty() || ![b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite)) { fail('has no real size; build it again'); continue; }
  if (Math.abs(size.y - HEIGHTS[role]) > 0.01) fail(`height ${size.y.toFixed(3)}, should be ${HEIGHTS[role]}`);
  if (Math.abs(b.min.y) > 0.005) fail('should stand on y = 0');
  if (Math.abs((b.min.x + b.max.x) / 2) > 0.01 || Math.abs((b.min.z + b.max.z) / 2) > 0.01) fail('should be centred on x and z');
  if (Math.max(size.x, size.z) > MAX_WIDTH) fail(`${Math.max(size.x, size.z).toFixed(2)} wide; at most ${MAX_WIDTH}, so it fits its square on the board`);
  if (tris > MAX_TRIANGLES) fail(`${tris} triangles; keep it under ${MAX_TRIANGLES}`);
  const sig = `${tris}|${(size.x / size.y).toFixed(2)}|${(size.z / size.y).toFixed(2)}`;
  looks[side] ??= {};
  if (looks[side][sig]) warn(`same size and triangle count as the ${looks[side][sig]}: did you give it its own look yet?`);
  else looks[side][sig] = role;
  if (failed === before) console.log(`  ✓ ${(buf.byteLength / 1024).toFixed(0)} KB, ${tris} triangles, ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`);
}
if (total > MAX_SET_BYTES) { failed++; console.log(`\n✗ The set is ${(total / 1e6).toFixed(2)} MB; keep all 12 together under ${MAX_SET_BYTES / 1e6} MB (fewer segments on curves)`); }
else console.log(`\nSet size ${(total / 1e6).toFixed(2)} MB of ${MAX_SET_BYTES / 1e6} MB.`);
console.log(failed ? `${failed} problem(s). Fix them, build again, check again.`
  : `All 12 pieces pass the numbers${warnings ? ` (${warnings} hint(s) above)` : ''}. The checker can't see what a piece looks like:\n` +
    `now the eye test. npm run preview, then Line-up and From above: can someone name every piece, and is every part attached, with nothing floating loose?`);
process.exit(failed ? 1 : 0);
