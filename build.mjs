// Build a set's 12 models: node build.mjs <set-id>  →  out/<set-id>/<side>-<role>.glb
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
let set;
try { set = readSet(id); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); }
// props.mjs: required to dress the Catgent; optional for an open design that brings its own models.
const propsFile = path.resolve('sets', id, 'props.mjs');
const props = fs.existsSync(propsFile) ? (await import(pathToFileURL(propsFile).href)).default
  : set.figure === 'own' ? () => {} : (console.error(`✗ No sets/${id}/props.mjs. Copy it from sets/_template.`), process.exit(1));

// Bring your own model (open design): sets/<id>/models/<side>-<role>.glb, or <role>.glb for both sides.
// Only a self-contained .glb with plain colours: no textures, no outside files, no compression.
const MAX_SOURCE_BYTES = 25_000_000;
async function ownModel(side, role) {
  for (const name of [`${side}-${role}.glb`, `${role}.glb`]) {
    const file = path.resolve('sets', id, 'models', name);
    if (!fs.existsSync(file)) continue;
    const where = `sets/${id}/models/${name}`;
    const buf = fs.readFileSync(file);
    if (buf.byteLength > MAX_SOURCE_BYTES) throw Error(`${where} is ${(buf.byteLength / 1e6).toFixed(1)} MB; keep a model file under ${MAX_SOURCE_BYTES / 1e6} MB (fewer polygons)`);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const dv = new DataView(ab);
    if (ab.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) throw Error(`${where} isn't a .glb file. Export as glTF Binary (.glb).`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, dv.getUint32(12, true)))); } catch { throw Error(`${where} can't be read. Export it again as glTF Binary (.glb).`); }
    if (json.images?.length || json.textures?.length) throw Error(`${where} uses textures or images. Use plain colours (materials) only, then export again.`);
    if ((json.buffers ?? []).some((b) => b.uri !== undefined)) throw Error(`${where} points to other files. Export everything inside one .glb.`);
    if (json.extensionsRequired?.length) throw Error(`${where} needs ${json.extensionsRequired.join(', ')}. Export without compression (no Draco or meshopt).`);
    let gltf;
    try { gltf = await new GLTFLoader().parseAsync(ab, ''); } catch (e) { throw Error(`${where} can't be read (${e.message}). Export it again as glTF Binary (.glb).`); }
    gltf.scene.name = `Model ${name}`;
    return gltf.scene;
  }
  return null;
}

// A material the board can show: imported ones that aren't standard (or are missing) become a plain standard one.
function usable(m) {
  if (m?.isMeshStandardMaterial || m?.isMeshBasicMaterial) return m;
  const s = new T.MeshStandardMaterial({ color: m?.color ?? '#cccccc', roughness: 0.85 });
  s.name = m?.name || 'Plain';
  return s;
}
const notes = new Set();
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

const built = [], empty = [];
for (const side of SIDES) for (const role of ROLES) {
  // Track 1 dresses the Catgent; track 2 ("figure": "own") starts from an empty piece.
  let ownPiece = null;
  if (set.figure === 'own') {
    try { ownPiece = await ownModel(side, role); } catch (e) { console.error(`✗ ${side}-${role}: ${e.message}`); process.exit(1); }
  }
  const { root, propRoot, kit } = set.figure === 'own' ? ownFigure(ownPiece) : buildCatgent({ coat: set.coats[role], kitten: role === 'pawn' });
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
    if (g.getAttribute('color')) notes.add('vertex colours are left out: give the model materials (plain colours) instead');
    if (m.isSkinnedMesh || Object.keys(g.morphAttributes).length) notes.add('animation is left out: each piece is kept as it stands');
    g.morphAttributes = {};
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal'].includes(key)) g.deleteAttribute(key);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.index) { const a = new Uint32Array(g.getAttribute('position').count); a.forEach((_, i) => (a[i] = i)); g.setIndex(new T.BufferAttribute(a, 1)); }
    if (m.matrixWorld.determinant() < 0) for (let i = 0; i < g.index.count; i += 3) { const v = g.index.getX(i + 1); g.index.setX(i + 1, g.index.getX(i + 2)); g.index.setX(i + 2, v); }
    // A mesh with several materials is split into one part per material.
    const parts = !Array.isArray(m.material) ? [[g, m.material]]
      : (g.groups.length ? g.groups : [{ start: 0, count: g.index.count, materialIndex: 0 }]).map(({ start, count, materialIndex }) => {
          const s = new T.BufferGeometry();
          for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a);
          s.setIndex(new T.BufferAttribute(g.index.array.slice(start, start + count), 1));
          return [s, m.material[materialIndex ?? 0]];
        });
    for (const [geo, material0] of parts) {
      geo.clearGroups();
      const material = usable(material0);
      const key = matKey(material);
      if (!groups.has(key)) groups.set(key, { material, geos: [] });
      groups.get(key).geos.push(geo);
    }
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
  if (b.isEmpty()) {
    // Open design, piece by piece: a role with nothing yet is skipped (and any old model removed), so the rest can be previewed.
    empty.push(`${side}-${role}`);
    fs.rmSync(path.join(out, `${side}-${role}.glb`), { force: true });
    continue;
  }
  if (![b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite) || b.max.y - b.min.y <= 0) {
    console.error(`✗ ${side}-${role}: the piece's size isn't a real number (a scale or position of Infinity or NaN?).`);
    process.exit(1);
  }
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
  built.push(`${side}-${role}`);
  console.log(`${side}-${role}.glb  ${(bytes.byteLength / 1024).toFixed(0)} KB`);
}
if (!built.length) { console.error(`✗ props.mjs made nothing for any piece yet. Start with the king.`); process.exit(1); }
fs.writeFileSync(path.join(out, 'set.json'), JSON.stringify({ ...set, built }, null, 2) + '\n');
for (const n of notes) console.log(`\nNote: ${n}.`);
if (empty.length) console.log(`\nNothing yet for: ${empty.join(', ')} (skipped). Preview what's built; check.mjs passes once all 12 are designed.`);
console.log(`\nBuilt ${id}: ${built.length} of 12 models in out/${id}/. Next: node check.mjs ${id}, then npm run preview.`);
