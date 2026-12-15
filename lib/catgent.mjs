// The Catgent figure. DO NOT CHANGE THIS FILE for a set: the Catgent's look is fixed.
// A set changes what's around the cat (props, plinth-free accessories, materials) in its own props.mjs.
//
// Built from simple shapes with three.js, after the approved Sculpted Catgents set
// (agent:codex for Catfooding, 12 Dec 2026). Units are the model's own; build.mjs scales
// each piece to its role's height at the end.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };

/** The coats a piece can wear: [fur, forehead, ink, collar, ear lining], edge = whiskers and ear outline. */
export const COATS = deepFreeze({
  violet: { fur: '#66399B', cap: '#8B58BD', ink: '#291731', collar: '#482367', pink: '#F1A6D2', edge: '#66399B' },
  pink: { fur: '#D55492', cap: '#F68FBB', ink: '#4B2029', collar: '#A93673', pink: '#F6B5D4', edge: '#93305E' },
  calico: { fur: '#E39043', cap: '#F3AD70', ink: '#452832', collar: '#6C3B40', pink: '#F1AC9F', edge: '#482D34', markings: '#482D34' },
  lilac: { fur: '#AB98C0', cap: '#D0BEDC', ink: '#422A34', collar: '#704D99', pink: '#E9AFCA', edge: '#6B557E' },
  gold: { fur: '#CD973E', cap: '#E7B45F', ink: '#4B2D20', collar: '#81581E', pink: '#F0C181', edge: '#735026' },
  red: { fur: '#8D1D36', cap: '#D96979', ink: '#4A1A25', collar: '#8D283E', pink: '#EE9EB7', edge: '#682031' },
});

/** Where things are on the cat, after it's built (use these in props.mjs). */
export const ANCHORS = deepFreeze({
  headTop: 1.045, // top of the head; a hat or crown sits from here up
  headCentre: [0, 0.72, 0],
  collar: [0, 0.365, 0],
  bell: [0, 0.258, 0.222],
  leftPaw: [-0.108, 0.07, 0.18],
  rightPaw: [0.108, 0.07, 0.18],
  tailTip: [0.35, 0.43, -0.1],
  front: '+Z',
});

/** Shape helpers that add meshes to `root`. Each call makes its own geometry, so nothing is shared. */
function shapes(root) {
  const sphere = new T.SphereGeometry(1, 32, 20);
  const detailSphere = new T.SphereGeometry(1, 12, 8);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12, 1);
  const roundBox = new RoundedBoxGeometry(1, 1, 1, 1, 0.11);

  function mesh(name, geo, material, position = [0, 0, 0], scale = [1, 1, 1]) {
    const m = new T.Mesh(geo, material);
    m.name = name;
    m.position.set(...position);
    m.scale.set(...scale);
    root.add(m);
    return m;
  }
  const ell = (name, pos, scale, material, detail = false) => mesh(name, detail ? detailSphere : sphere, material, pos, scale);
  const box = (name, pos, scale, material) => mesh(name, roundBox, material, pos, scale);
  function tube(name, points, radius, material, segments = 16) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return mesh(name, new T.TubeGeometry(curve, segments, radius, 6, false), material);
  }
  function rod(name, a, b, radius, material) {
    const v1 = new T.Vector3(...a), v2 = new T.Vector3(...b);
    const m = mesh(name, cylinder, material, v1.clone().add(v2).multiplyScalar(0.5).toArray(), [radius, v1.distanceTo(v2), radius]);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v2.sub(v1).normalize());
    return m;
  }
  function extrude(name, points, depth, material, position = [0, 0, 0], bevel = 0.008) {
    const s = new T.Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
    return mesh(name, geo, material, position);
  }

  /**
   * Pixel art in 3D. grid: rows of characters, top row first (one layer, seen from the front),
   * or an array of such layers, front layer first. colours: { character: material }; a space or
   * a character not in colours is empty. size: one cube's edge. The grid's bottom centre sits at
   * position, facing +Z. Cubes of one colour become one mesh.
   */
  function voxel(name, grid, colours, { size = 0.05, position = [0, 0, 0] } = {}) {
    const layers = typeof grid[0] === 'string' ? [grid] : grid;
    const rows = layers[0].length, cols = Math.max(...layers.flat().map((r) => r.length));
    const byChar = {};
    layers.forEach((layer, z) => layer.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!colours[ch]) return;
      const g = new T.BoxGeometry(size, size, size);
      g.translate((x - (cols - 1) / 2) * size, (rows - 1 - y + 0.5) * size, ((layers.length - 1) / 2 - z) * size);
      (byChar[ch] ??= []).push(g);
    })));
    const group = new T.Group();
    group.name = name;
    group.position.set(...position);
    for (const [ch, geos] of Object.entries(byChar)) {
      const m = new T.Mesh(mergeGeometries(geos, false), colours[ch]);
      m.name = `${name} ${ch}`;
      group.add(m);
    }
    root.add(group);
    return group;
  }
  return { mesh, ell, box, tube, rod, extrude, voxel, sphere, detailSphere, cylinder, roundBox };
}

/**
 * Build a Catgent. Returns { root, propRoot, kit }: root is a THREE.Group with the cat in it;
 * kit has the helpers and materials props.mjs uses to add its own pieces, which go in propRoot.
 * kitten: true gives the pawn's kitten face.
 */
export function buildCatgent({ coat = 'violet', kitten = false } = {}) {
  const C = Object.hasOwn(COATS, coat) ? COATS[coat] : undefined;
  if (!C) throw Error(`Unknown coat "${coat}". Coats: ${Object.keys(COATS).join(', ')}`);
  const root = new T.Group();
  const materials = {};
  function mat(name, color, roughness = 0.85, metalness = 0) {
    if (materials[name]) return materials[name];
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    m.name = name;
    return (materials[name] = m);
  }
  const fur = mat('Coat', C.fur);
  const cap = mat('Forehead marking', C.cap);
  const cream = mat('Cream muzzle and paws', '#FFF0E3');
  const pink = mat('Ear lining', C.pink);
  const cheek = mat('Cheeks', '#F17EB5');
  const ink = mat('Eyes and mouth', C.ink, 0.73);
  const white = mat('Eye highlights', '#FFFDFC');
  const collar = mat('Collar', C.collar);
  const bellGold = mat('Bell gold', '#F3BD35', 0.48, 0.3);
  const edge = mat('Coat outlines', C.edge);

  const { mesh, ell, box, tube, rod, extrude, sphere, detailSphere, cylinder, roundBox } = shapes(root);

  // The face is curved onto the head. Head ellipsoid before the head is lowered onto the collar.
  const HX = 0.465, HY = 0.325, HZ = 0.285, HC = 0.795;
  function surface(x, y, offset = 0) {
    const s = Math.max(0.001, 1 - (x / HX) ** 2 - ((y - HC) / HY) ** 2);
    const z = HZ * Math.sqrt(s);
    const n = new T.Vector3(x / (HX * HX), (y - HC) / (HY * HY), z / (HZ * HZ)).normalize();
    return { p: new T.Vector3(x, y, z).addScaledVector(n, offset), n };
  }
  function patchRaw(name, points, material, offset = 0.012) {
    const shape = new T.Shape(points.map((p) => new T.Vector2(...p)));
    const base = new T.ShapeGeometry(shape).toNonIndexed();
    const pos = base.getAttribute('position');
    const verts = [];
    function split(a, b, c, depth = 0) {
      const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a);
      if (Math.max(ab, bc, ca) > 0.065 && depth < 6) {
        const x = a.clone().add(b).multiplyScalar(0.5), y = b.clone().add(c).multiplyScalar(0.5), z = c.clone().add(a).multiplyScalar(0.5);
        split(a, x, z, depth + 1); split(x, b, y, depth + 1); split(z, y, c, depth + 1); split(x, y, z, depth + 1);
      } else verts.push(a, b, c);
    }
    for (let i = 0; i < pos.count; i += 3)
      split(new T.Vector3().fromBufferAttribute(pos, i), new T.Vector3().fromBufferAttribute(pos, i + 1), new T.Vector3().fromBufferAttribute(pos, i + 2));
    const pp = [], nn = [];
    for (const v of verts) {
      const s = surface(v.x, v.y + HC, offset);
      pp.push(...s.p.toArray());
      nn.push(...s.n.toArray());
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
    return mesh(name, g, material);
  }
  function faceObject(name, x, y, geometry, material, scale, offset = 0.014) {
    const s = surface(x, y, offset);
    const m = mesh(name, geometry, material, s.p.toArray(), scale);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), s.n);
    return m;
  }

  // Body: real volume.
  ell('Head', [0, 0.795, 0], [0.465, 0.325, 0.285], fur);
  const torso = ell('Torso', [0, 0.225, -0.015], [0.245, 0.225, 0.195], fur);
  ell('Left arm', [-0.19, 0.205, 0.065], [0.075, 0.16, 0.105], fur, true);
  ell('Right arm', [0.19, 0.205, 0.065], [0.075, 0.16, 0.105], fur, true);
  for (const sign of [-1, 1]) ell(sign < 0 ? 'Left paw' : 'Right paw', [sign * 0.108, 0.07, 0.18], [0.095, 0.07, 0.1], cream, true);
  const tailCurve = new T.CatmullRomCurve3([[0.18, 0.095, -0.13], [0.31, 0.12, -0.14], [0.355, 0.28, -0.12], [0.35, 0.43, -0.1]].map((p) => new T.Vector3(...p)));
  function tailSegment(name, start, end, material) {
    const curve = new T.Curve();
    curve.getPoint = (t) => tailCurve.getPoint(start + (end - start) * t);
    mesh(name, new T.TubeGeometry(curve, 14, 0.043, 8, false), material);
  }
  tailSegment('Tail', 0, 0.77, fur);
  tailSegment('Tail tip', 0.77, 1, cream);
  ell('Tail tip end', [0.35, 0.43, -0.1], [0.043, 0.043, 0.043], cream, true);

  function earShape(inner = false) {
    const s = new T.Shape();
    if (!inner) {
      s.moveTo(-0.1, 0); s.quadraticCurveTo(-0.12, 0.03, -0.07, 0.23); s.quadraticCurveTo(-0.06, 0.26, -0.035, 0.238);
      s.quadraticCurveTo(0.055, 0.16, 0.105, 0.005); s.quadraticCurveTo(0, -0.03, -0.1, 0);
    } else {
      s.moveTo(-0.054, 0.035); s.quadraticCurveTo(-0.06, 0.08, -0.045, 0.185); s.quadraticCurveTo(-0.04, 0.2, -0.025, 0.18); s.lineTo(0.052, 0.04); s.closePath();
    }
    return s;
  }
  const ears = [];
  for (const sign of [-1, 1]) {
    const outer = new T.ExtrudeGeometry(earShape(), { depth: 0.09, steps: 1, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2, curveSegments: 6 });
    const inner = new T.ExtrudeGeometry(earShape(true), { depth: 0.009, steps: 1, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1, curveSegments: 5 });
    ears.push(mesh(sign < 0 ? 'Left ear' : 'Right ear', outer, fur, [sign * 0.305, 0.946, -0.018], [sign < 0 ? 1 : -1, 1, 1]));
    mesh(sign < 0 ? 'Left ear lining' : 'Right ear lining', inner, pink, [sign * 0.305, 0.946, 0.091], [sign < 0 ? 1 : -1, 1, 1]);
  }

  // Face.
  const contour = [[-0.405, -0.09], [-0.395, 0.02], [-0.35, 0.13], [-0.25, 0.205], [-0.11, 0.205], [0, 0.12], [0.11, 0.205], [0.25, 0.205], [0.35, 0.13], [0.395, 0.02], [0.405, -0.09], [0.3, -0.22], [0.12, -0.27], [-0.12, -0.27], [-0.3, -0.22]];
  const kittenContour = [[-0.405, -0.09], [-0.395, -0.02], [-0.28, 0.005], [-0.11, -0.02], [0, -0.045], [0.11, -0.02], [0.28, 0.005], [0.395, -0.02], [0.405, -0.09], [0.3, -0.22], [0.12, -0.27], [-0.12, -0.27], [-0.3, -0.22]];
  const smooth = new T.CatmullRomCurve3((kitten ? kittenContour : contour).map(([x, y]) => new T.Vector3(x, y, 0)), true, 'centripetal').getPoints(64).slice(0, -1).map((v) => [v.x, v.y]);
  const onFace = [];
  onFace.push(patchRaw('Face', smooth, cream));
  onFace.push(patchRaw('Forehead highlight', [[-0.135, 0.265], [0.135, 0.265], [0, 0.125]], cap, 0.003));
  const whiskers = [];
  for (const sign of [-1, 1]) {
    const eye = faceObject(sign < 0 ? 'Left eye' : 'Right eye', sign * 0.151, 0.805, roundBox, ink, [0.134, 0.137, 0.029], 0.019);
    const shine = new T.Mesh(roundBox, white);
    shine.name = 'Eye highlight';
    shine.scale.set(0.045 / 0.134, 0.045 / 0.137, 0.006 / 0.029);
    shine.position.set(-0.2, 0.23, 0.57);
    eye.add(shine);
    faceObject(sign < 0 ? 'Left blush' : 'Right blush', sign * 0.279, 0.71, detailSphere, cheek, [0.051, 0.036, 0.008], 0.006);
    for (const [dy, len] of [[0.01, 0.106], [-0.045, 0.098]]) {
      const x1 = sign * 0.385, x2 = sign * (0.385 + len);
      whiskers.push(rod('Whisker', [x1, 0.79 + dy, 0.159], [x2, 0.79 + dy - 0.005, 0.115], 0.009, fur));
    }
  }
  faceObject('Nose', 0, 0.735, detailSphere, ink, [0.027, 0.018, 0.015], 0.012);
  const mouthXY = [[-0.042, 0.713], [-0.025, 0.698], [0, 0.716], [0.025, 0.698], [0.042, 0.713]];
  onFace.push(tube('Smile', mouthXY.map(([x, y]) => surface(x, y, 0.013).p.toArray()), 0.006, ink, 12));
  rod('Nose stem', surface(0, 0.73, 0.013).p.toArray(), surface(0, 0.716, 0.013).p.toArray(), 0.0055, ink);
  if (kitten) {
    for (const sign of [-1, 1]) {
      const x = sign * 0.151, y = 0.01;
      const pts = [[x - 0.1, y + 0.05], [x - 0.055, y + 0.1], [x + 0.055, y + 0.1], [x + 0.1, y + 0.05], [x + 0.1, y - 0.05], [x + 0.055, y - 0.1], [x - 0.055, y - 0.1], [x - 0.1, y - 0.05]];
      const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p, 0)), true).getPoints(32).slice(0, -1).map((v) => [v.x, v.y]);
      onFace.push(patchRaw('Kitten eye surround', curve, cream, 0.015));
    }
    onFace.push(patchRaw('Kitten eye bridge', [[-0.05, 0.002], [0.05, 0.002], [0.05, 0.021], [-0.05, 0.021]], cream, 0.015));
  }
  if (C.markings) {
    const dark = mat('Coat markings', C.markings);
    torso.material = dark;
    for (const e of ears) e.material = dark;
    onFace.push(patchRaw('Forehead patch', [[-0.02, 0.3], [0.145, 0.28], [0.095, 0.09], [0.035, 0.08]], dark, 0.015));
  }
  for (const w of whiskers) w.material = edge;
  for (const e of ears) if (!C.markings) e.material = edge;

  // Collar and bell.
  const collarMesh = mesh('Collar', new T.TorusGeometry(0.156, 0.024, 6, 24), collar, [0, 0.365, 0]);
  collarMesh.rotation.x = Math.PI / 2;
  if (C.markings) collarMesh.material = materials['Coat markings'];
  ell('Bell', [0, 0.258, 0.222], [0.053, 0.055, 0.043], bellGold, true);
  box('Bell slit', [0, 0.259, 0.265], [0.037, 0.006, 0.004], ink);
  box('Bell slit', [0, 0.246, 0.266], [0.006, 0.025, 0.004], ink);

  // Bring the head down onto its collar.
  for (const m of root.children) if (m.position.y > 0.65 || onFace.includes(m)) m.position.y -= 0.075;

  // The props get their own root, their own shapes and copies of the cat's materials, so a set
  // can't change the cat by accident. (props.mjs is code you run: this guards against mistakes,
  // it isn't a sandbox. build.mjs also checks the cat is unchanged after props.)
  const propRoot = new T.Group();
  propRoot.name = 'Props';
  const propMaterials = {};
  function propMat(name, color, roughness = 0.85, metalness = 0) {
    if (propMaterials[name]) return propMaterials[name];
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    m.name = name;
    return (propMaterials[name] = m);
  }
  const copy = (m) => (propMaterials[m.name] ??= m.clone());
  const { mesh: pMesh, ell: pEll, box: pBox, tube: pTube, rod: pRod, extrude: pExtrude, voxel: pVoxel } = shapes(propRoot);
  const kit = Object.freeze({
    T, mat: propMat, mesh: pMesh, ell: pEll, box: pBox, tube: pTube, rod: pRod, extrude: pExtrude, voxel: pVoxel,
    materials: Object.freeze({ fur: copy(fur), cap: copy(cap), cream: copy(cream), pink: copy(pink), cheek: copy(cheek), ink: copy(ink), white: copy(white), collar: copy(collar), edge: copy(edge) }),
    coat: C,
    anchors: ANCHORS,
  });
  return { root, propRoot, kit };
}

/**
 * Open design: no Catgent, an empty piece. Returns { root, propRoot, kit } like buildCatgent, with
 * the same helpers; props.mjs makes the whole piece (a cat of your own, pixels, anything).
 * model: a piece the person made in a 3D tool (from the set's models/ folder), or null. It's put in
 * the piece and passed to props.mjs as kit.model, to turn, move, scale or add to.
 */
export function ownFigure(model = null) {
  const root = new T.Group();
  const propRoot = new T.Group();
  propRoot.name = 'Piece';
  const materials = {};
  function mat(name, color, roughness = 0.85, metalness = 0) {
    if (materials[name]) return materials[name];
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    m.name = name;
    return (materials[name] = m);
  }
  const { mesh, ell, box, tube, rod, extrude, voxel } = shapes(propRoot);
  if (model) propRoot.add(model);
  const kit = Object.freeze({ T, mat, mesh, ell, box, tube, rod, extrude, voxel, model, materials: Object.freeze({}), coat: null, anchors: null });
  return { root, propRoot, kit };
}
