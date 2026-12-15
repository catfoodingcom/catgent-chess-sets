// Build a set's 12 models: node build.mjs <set-id>  →  out/<set-id>/<side>-<role>.glb
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCatgent, ownFigure } from './lib/catgent.mjs';
import { ROLES, SIDES, HEIGHTS, readSet } from './lib/spec.mjs';

// GLTFExporter needs FileReader, which Node doesn't have.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((v) => { this.result = v; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then((v) => { this.result = `data:${blob.type};base64,${Buffer.from(v).toString('base64')}`; this.onloadend?.(); }); }
};

const id = process.argv[2];
if (!id) { console.error('Usage: node build.mjs <set-id>   (a folder in sets/)'); process.exit(2); }
const set = readSet(id);
const props = (await import(pathToFileURL(path.resolve('sets', id, 'props.mjs')).href)).default;
const out = path.resolve('out', id);
fs.mkdirSync(out, { recursive: true });

// A fingerprint of the cat: every shape, where it is, and its material. props() must not change it.
function fingerprint(root) {
  const h = crypto.createHash('sha256');
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    h.update(o.name + o.matrixWorld.elements.join(','));
    if (!o.isMesh) return;
    const g = o.geometry, m = o.material;
    for (const a of ['position', 'normal']) if (g.attributes[a]) h.update(Buffer.from(g.attributes[a].array.buffer, g.attributes[a].array.byteOffset, g.attributes[a].array.byteLength));
    if (g.index) h.update(Buffer.from(g.index.array.buffer, g.index.array.byteOffset, g.index.array.byteLength));
    h.update(`${m.name}|${m.color.getHexString()}|${m.roughness}|${m.metalness}|${m.visible}|${m.opacity}`);
  });
  return h.digest('hex');
}

// Shapes with the same material name and settings merge into one mesh (a prop using kit.materials.cream joins the cat's cream).
const matKey = (m) => `${m.name}|${m.color.getHexString()}|${m.roughness}|${m.metalness}`;

for (const side of SIDES) for (const role of ROLES) {
  // Track 1 dresses the Catgent; track 2 ("figure": "own") starts from an empty piece.
  const { root, propRoot, kit } = set.figure === 'own' ? ownFigure() : buildCatgent({ coat: set.coats[role], kitten: role === 'pawn' });
  const before = fingerprint(root);
  try { props(role, side, kit); } catch (e) {
    console.error(`✗ ${side}-${role}: props.mjs failed: ${e.message}`);
    if (e instanceof TypeError && /read.only|frozen|not extensible/i.test(e.message)) console.error('  The cat, its coats and anchors are fixed: read them, make your own with kit.mat and the helpers.');
    process.exit(1);
  }
  if (fingerprint(root) !== before) {
    console.error(`✗ ${side}-${role}: props.mjs changed the Catgent itself. Add props with the kit's helpers; the cat stays as it is.`);
    process.exit(1);
  }

  // Bake: y up, feet at 0, centred in x and z, scaled to the role's height, one mesh per material.
  const piece = new T.Group();
  piece.add(root, propRoot);
  piece.updateMatrixWorld(true);
  const groups = new Map();
  piece.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal'].includes(key)) g.deleteAttribute(key);
    if (!g.index) { const a = new Uint32Array(g.getAttribute('position').count); a.forEach((_, i) => (a[i] = i)); g.setIndex(new T.BufferAttribute(a, 1)); }
    if (m.matrixWorld.determinant() < 0) for (let i = 0; i < g.index.count; i += 3) { const v = g.index.getX(i + 1); g.index.setX(i + 1, g.index.getX(i + 2)); g.index.setX(i + 2, v); }
    const key = matKey(m.material);
    if (!groups.has(key)) groups.set(key, { material: m.material, geos: [] });
    groups.get(key).geos.push(g);
  });
  const model = new T.Group();
  model.name = `${side}-${role}`;
  for (const { material, geos } of groups.values()) {
    const geometry = mergeVertices(mergeGeometries(geos, false), 1e-5);
    const m = new T.Mesh(geometry, material);
    m.name = material.name;
    model.add(m);
  }
  const b = new T.Box3().setFromObject(model);
  if (b.isEmpty()) { console.error(`✗ ${side}-${role}: props.mjs made nothing for this piece (still a TODO?). With "figure": "own" every role needs a design.`); process.exit(1); }
  const k = HEIGHTS[role] / (b.max.y - b.min.y);
  for (const m of model.children) {
    m.geometry.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    m.geometry.scale(k, k, k);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  model.userData = { set: set.id, side, role, front: '+Z', up: '+Y', noBase: true };
  const bytes = await new GLTFExporter().parseAsync(model, { binary: true, onlyVisible: true, trs: false });
  fs.writeFileSync(path.join(out, `${side}-${role}.glb`), Buffer.from(bytes));
  console.log(`${side}-${role}.glb  ${(bytes.byteLength / 1024).toFixed(0)} KB`);
}
fs.writeFileSync(path.join(out, 'set.json'), JSON.stringify(set, null, 2) + '\n');
console.log(`\nBuilt ${id}: 12 models in out/${id}/. Next: node check.mjs ${id}, then npm run preview.`);
