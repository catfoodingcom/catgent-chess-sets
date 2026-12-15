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
// The file is checked before it's loaded, so a small file can't ask for a huge amount of work.
const MAX_SOURCE_BYTES = 25_000_000;
const MAX_SOURCE_TRIANGLES = 1_000_000; // work limit for loading; the built piece must still be under 60,000
const MAX_NODES = 10_000;
const MAX_MORPH_POINTS = 1_000_000; // shape keys are left out, but loading still reads them
const OK_EXTENSIONS = /^(KHR_materials_\w+|KHR_mesh_quantization|KHR_lights_punctual|KHR_texture_transform)$/;
const notes = new Set();
const warned = new Set(); // early warnings, printed once a file

function scanGlb(ab, where) {
  const dv = new DataView(ab);
  const again = 'Export it again as glTF Binary (.glb).';
  if (ab.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) throw Error(`${where} isn't a .glb file. Export as glTF Binary (.glb).`);
  const jsonLen = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== 0x4e4f534a || 20 + jsonLen > ab.byteLength) throw Error(`${where} can't be read. ${again}`);
  let json;
  try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen))); } catch { throw Error(`${where} can't be read. ${again}`); }
  let binLen = 0;
  const at = 20 + jsonLen;
  if (at + 8 <= ab.byteLength && dv.getUint32(at + 4, true) === 0x004e4942) binLen = Math.min(dv.getUint32(at, true), ab.byteLength - at - 8);
  if (json.images?.length || json.textures?.length) throw Error(`${where} uses textures or images. Use plain colours (materials) only, then export again.`);
  if ((json.buffers ?? []).some((b) => b.uri !== undefined)) throw Error(`${where} points to other files. Export everything inside one .glb.`);
  if (json.extensionsRequired?.length) throw Error(`${where} needs ${json.extensionsRequired.join(', ')}. Export without compression (no Draco or meshopt).`);
  const odd = (json.extensionsUsed ?? []).filter((e) => !OK_EXTENSIONS.test(e));
  if (odd.length) throw Error(`${where} uses ${odd.join(', ')}, which the kit doesn't bake${odd.includes('EXT_mesh_gpu_instancing') ? ' (instancing: apply it so every copy is real geometry)' : ''}. ${again}`);
  // Every number the file declares must fit inside the file itself.
  const buffers = json.buffers ?? [];
  if (buffers.length > 1 || (buffers[0] && !(buffers[0].byteLength <= binLen))) throw Error(`${where} is damaged (its data is shorter than it says). ${again}`);
  const views = json.bufferViews ?? [];
  for (const v of views) if (!(v.buffer === 0 && (v.byteOffset ?? 0) + v.byteLength <= (buffers[0]?.byteLength ?? 0))) throw Error(`${where} is damaged (a data range is outside the file). ${again}`);
  const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const ITEMS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  const accessors = json.accessors ?? [];
  for (const a of accessors) {
    const v = views[a.bufferView];
    if (a.sparse || !v) throw Error(`${where} has data without contents (a sparse or empty accessor). ${again}`);
    const elem = (SIZE[a.componentType] ?? NaN) * (ITEMS[a.type] ?? NaN);
    const stride = v.byteStride ?? elem;
    if (!(Number.isInteger(a.count) && a.count > 0 && (a.byteOffset ?? 0) + stride * (a.count - 1) + elem <= v.byteLength)) throw Error(`${where} is damaged (a list of points is longer than its data). ${again}`);
  }
  // Walk the scene as it will be loaded: every node once, and count the triangles it makes.
  const nodes = json.nodes ?? [];
  if (nodes.length > MAX_NODES) throw Error(`${where} has ${nodes.length} objects; keep it under ${MAX_NODES} (join them in your 3D tool).`);
  const scene = json.scenes?.[json.scene ?? 0];
  const seen = new Set();
  let triangles = 0, morphPoints = 0;
  const visit = (i) => {
    const n = nodes[i];
    if (!n || seen.has(i)) throw Error(`${where} has an object inside itself or used twice. ${again}`);
    seen.add(i);
    for (const p of json.meshes?.[n.mesh]?.primitives ?? []) {
      const pos = accessors[p.attributes?.POSITION];
      if (!pos) throw Error(`${where} has a shape with no points (no POSITION). ${again}`);
      const mode = p.mode ?? 4, count = p.indices !== undefined ? accessors[p.indices]?.count ?? NaN : pos.count;
      if (!Number.isFinite(count)) throw Error(`${where} has a shape with missing indices. ${again}`);
      for (const t of p.targets ?? []) for (const k of Object.keys(t)) morphPoints += accessors[t[k]]?.count ?? 0;
      triangles += mode === 4 ? count / 3 : mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0;
    }
    for (const c of n.children ?? []) visit(c);
  };
  for (const r of scene?.nodes ?? []) visit(r);
  if (morphPoints > MAX_MORPH_POINTS) throw Error(`${where} has ${morphPoints.toLocaleString('en')} shape-key points; they're left out anyway. Export with Shape Keys off (Blender: Data → Shape Keys).`);
  if (triangles > MAX_SOURCE_TRIANGLES) throw Error(`${where} has ${Math.round(triangles).toLocaleString('en')} triangles; a piece must end up under 60,000. Simplify it (Blender: Decimate modifier) and export again.`);
  if (triangles > 60000 && !warned.has(where)) { warned.add(where); console.log(`⚠ ${where} has ${Math.round(triangles).toLocaleString('en')} triangles; check.mjs allows 60,000 a piece. Simplify it (Blender: Decimate modifier).`); }
}

// Imported materials become plain standard ones, keeping what the board can show: colour, roughness,
// metalness, glow, see-through and two-sided. Anything else is named in a note.
function plain(m) {
  const std = m?.isMeshStandardMaterial;
  const s = new T.MeshStandardMaterial({
    color: m?.color ?? '#cccccc', roughness: std ? m.roughness : 0.85, metalness: std ? m.metalness : 0,
    emissive: m?.emissive ?? 0x000000, emissiveIntensity: m?.emissiveIntensity ?? 1,
    opacity: m?.opacity ?? 1, transparent: !!m?.transparent, alphaTest: m?.alphaTest ?? 0, side: m?.side ?? T.FrontSide,
  });
  s.name = m?.name || 'Plain';
  if (m?.isMeshBasicMaterial) notes.add('unlit (shadeless) materials are shown lit, in the same colour');
  if (m?.isMeshPhysicalMaterial) notes.add('glass, sheen and clearcoat settings are left out; colour, roughness, metalness and transparency are kept');
  return s;
}

async function ownModel(side, role) {
  for (const name of [`${side}-${role}.glb`, `${role}.glb`]) {
    const file = path.resolve('sets', id, 'models', name);
    if (!fs.existsSync(file)) continue;
    const where = `sets/${id}/models/${name}`;
    const size = fs.statSync(file).size;
    if (size > MAX_SOURCE_BYTES) throw Error(`${where} is ${(size / 1e6).toFixed(1)} MB; keep a model file under ${MAX_SOURCE_BYTES / 1e6} MB (fewer polygons)`);
    const buf = fs.readFileSync(file);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    scanGlb(ab, where);
    let gltf;
    try { gltf = await new GLTFLoader().parseAsync(ab, ''); } catch (e) { throw Error(`${where} can't be read (${e.message}). Export it again as glTF Binary (.glb).`); }
    gltf.scene.traverse((o) => {
      if (o.isInstancedMesh) throw Error(`${where} uses instancing. Apply it so every copy is real geometry, then export again.`);
      if ((o.isLine || o.isPoints) && !o.isMesh) notes.add('lines and points are left out: only faces are kept');
      if (!o.isMesh) return;
      const pos = o.geometry.getAttribute('position');
      if (!pos || pos.itemSize !== 3 || !pos.count) throw Error(`${where} has a shape with no points. Export it again as glTF Binary (.glb).`);
      const idx = o.geometry.index;
      if (idx) for (let i = 0; i < idx.count; i++) if (idx.getX(i) >= pos.count) throw Error(`${where} has a shape pointing at points it doesn't have. Export it again as glTF Binary (.glb).`);
      o.material = Array.isArray(o.material) ? o.material.map(plain) : plain(o.material);
      if (Object.keys(o.geometry.morphAttributes).length) {
        // Shape keys and animation are left out: drop them now, so nothing copies them.
        notes.add('animation is left out: each piece is kept as it stands');
        o.geometry.morphAttributes = {};
        o.morphTargetInfluences = undefined;
        o.morphTargetDictionary = undefined;
      }
    });
    gltf.scene.name = `Model ${name}`;
    return gltf.scene;
  }
  return null;
}

// A material the board can show: one a props.mjs made that isn't standard (or is missing) becomes a plain standard one.
function usable(m) {
  if (m?.isMeshStandardMaterial || m?.isMeshBasicMaterial) return m;
  const s = new T.MeshStandardMaterial({ color: m?.color ?? '#cccccc', roughness: 0.85 });
  s.name = m?.name || 'Plain';
  return s;
}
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
const matKey = (m) => `${m.name}|${m.type}|${m.color.getHexString()}|${m.roughness}|${m.metalness}|${m.emissive?.getHexString()}|${m.emissiveIntensity}|${m.opacity}|${m.transparent}|${m.alphaTest}|${m.side}`;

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

  try {
    // Bake: y up, feet at 0, centred in x and z, scaled to the role's height, one mesh per material.
    const piece = new T.Group();
    piece.add(root, propRoot);
    piece.updateMatrixWorld(true);
    const groups = new Map();
    piece.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry.clone();
      const pos = g.getAttribute('position');
      if (!pos || pos.itemSize !== 3) throw Error(`the shape "${m.name || 'unnamed'}" has no points`);
      if (g.index) for (let i = 0; i < g.index.count; i++) if (g.index.getX(i) >= pos.count) throw Error(`the shape "${m.name || 'unnamed'}" points at points it doesn't have`);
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
  } catch (e) {
    console.error(`✗ ${side}-${role}: this piece couldn't be built (${e.message}).`);
    if (ownPiece) console.error('  If props.mjs doesn\'t explain it, export the model again from your 3D tool as glTF Binary (.glb).');
    process.exit(1);
  }
}
if (!built.length) { console.error(`✗ props.mjs made nothing for any piece yet. Start with the king.`); process.exit(1); }
fs.writeFileSync(path.join(out, 'set.json'), JSON.stringify({ ...set, built }, null, 2) + '\n');
for (const n of notes) console.log(`\nNote: ${n}.`);
if (empty.length) console.log(`\nNothing yet for: ${empty.join(', ')} (skipped). Preview what's built; check.mjs passes once all 12 are designed.`);
console.log(`\nBuilt ${id}: ${built.length} of 12 models in out/${id}/. Next: node check.mjs ${id}, then npm run preview.`);
