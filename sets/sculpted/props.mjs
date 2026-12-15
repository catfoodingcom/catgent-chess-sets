// Sculpted Catgents: what each piece wears. The example set; copy sets/_template to start your own.
// props(role, side, kit) adds meshes around the cat. The cat itself comes from lib/catgent.mjs.
// Coordinates: the cat sits at the origin facing +Z, y up; the top of its head is at kit.anchors.headTop.

export default function props(role, side, kit) {
  const { T, mat, mesh, ell, box, tube, rod, materials } = kit;
  const gold = mat('Satin gold', '#F3BD35', 0.48, 0.3);
  const gem = mat('Violet gems', '#643B97', 0.64);

  if (role === 'king') {
    mesh('Crown band', new T.CylinderGeometry(0.143, 0.127, 0.052, 20), gold, [0, 1.049, 0.005]);
    const lip = mesh('Crown rim', new T.TorusGeometry(0.133, 0.014, 6, 24), gold, [0, 1.028, 0.005]);
    lip.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      tube('Crown prong', [[s * 0.107, 1.065, 0.025], [s * 0.153, 1.115, 0.032], [s * 0.13, 1.17, 0.038], [s * 0.098, 1.149, 0.045]], 0.019, gold, 12);
      ell('Crown gem', [s * 0.088, 1.11, 0.079], [0.032, 0.044, 0.021], gem, true);
    }
    box('Crown centre', [0, 1.118, 0.041], [0.07, 0.135, 0.048], gold);
    box('Cross upright', [0, 1.24, 0.046], [0.043, 0.13, 0.042], gold);
    box('Cross bar', [0, 1.253, 0.046], [0.123, 0.041, 0.042], gold);
  }

  if (role === 'queen') {
    mesh('Tiara band', new T.CylinderGeometry(0.145, 0.13, 0.044, 20), gold, [0, 1.049, 0.005]);
    const s = new T.Shape();
    s.moveTo(-0.155, 1.055); s.lineTo(-0.147, 1.205); s.lineTo(-0.077, 1.13); s.lineTo(0, 1.285); s.lineTo(0.077, 1.13); s.lineTo(0.147, 1.205); s.lineTo(0.155, 1.055); s.closePath();
    mesh('Tiara', new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 3 }), gold, [0, 0, 0.015]);
    for (const [x, y, r] of [[-0.147, 1.205, 0.023], [0, 1.285, 0.026], [0.147, 1.205, 0.023]]) ell('Tiara tip', [x, y, 0.035], [r, r, r], gold, true);
    ell('Tiara gem', [0, 1.13, 0.063], [0.027, 0.035, 0.013], gem, true);
    // A waving paw.
    tube('Raised forearm', [[-0.16, 0.24, 0.16], [-0.27, 0.39, 0.21], [-0.35, 0.53, 0.24]], 0.061, materials.cream, 12);
    ell('Arm joint', [-0.16, 0.24, 0.16], [0.062, 0.062, 0.062], materials.cream, true);
    ell('Waving paw', [-0.365, 0.575, 0.24], [0.085, 0.095, 0.055], materials.cream, true);
    ell('Paw pad', [-0.36, 0.55, 0.296], [0.034, 0.031, 0.008], materials.cheek, true);
    for (const [x, y] of [[-0.414, 0.587], [-0.374, 0.625], [-0.331, 0.602]]) ell('Toe pad', [x, y, 0.291], [0.017, 0.022, 0.008], materials.cheek, true);
  }

  if (role === 'rook') {
    const ceramic = mat('Castle ceramic', '#CFC1DF', 0.8);
    const profile = [[0.274, 0.035], [0.316, 0.035], [0.316, 0.27], [0.274, 0.27], [0.274, 0.035]].map((p) => new T.Vector2(...p));
    mesh('Castle wall', new T.LatheGeometry(profile, 24), ceramic);
    for (let i = 0; i < 10; i++) {
      const a = (2 * Math.PI * i) / 10;
      box('Battlement', [Math.sin(a) * 0.295, 0.29, Math.cos(a) * 0.295], [0.1, 0.077, 0.067], ceramic).rotation.y = a;
    }
    box('Tower plaque', [0, 0.16, 0.327], [0.13, 0.16, 0.025], mat('Plaque violet', '#6D2AB1'));
    for (const x of [-0.036, 0, 0.036]) box('Plaque battlement', [x, 0.185, 0.345], [0.026, 0.033, 0.01], gold);
    box('Plaque tower', [0, 0.149, 0.345], [0.074, 0.06, 0.012], gold);
  }

  if (role === 'bishop') {
    const s = new T.Shape();
    s.moveTo(-0.145, 1.04); s.quadraticCurveTo(-0.19, 1.14, 0, 1.35); s.quadraticCurveTo(0.19, 1.14, 0.145, 1.04); s.closePath();
    mesh('Mitre', new T.ExtrudeGeometry(s, { depth: 0.055, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 10 }), gold);
    const inner = new T.Shape();
    inner.moveTo(-0.12, 1.06); inner.quadraticCurveTo(-0.15, 1.14, 0, 1.316); inner.quadraticCurveTo(0.15, 1.14, 0.12, 1.06); inner.closePath();
    mesh('Mitre panel', new T.ExtrudeGeometry(inner, { depth: 0.009, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 1, curveSegments: 8 }), materials.cream, [0, 0, 0.065]);
    box('Mitre stripe', [0, 1.17, 0.083], [0.038, 0.24, 0.01], materials.collar);
    rod('Mitre bar', [-0.049, 1.135, 0.1], [0.062, 1.235, 0.1], 0.014, gold);
    rod('Staff', [0.292, 0.035, 0.3], [0.405, 0.58, 0.3], 0.012, materials.collar);
    ell('Staff joint', [0.405, 0.58, 0.3], [0.033, 0.033, 0.033], gold, true);
    tube('Crozier', [[0.405, 0.6, 0.3], [0.505, 0.68, 0.3], [0.515, 0.77, 0.3], [0.43, 0.815, 0.3], [0.365, 0.77, 0.3], [0.385, 0.715, 0.3], [0.435, 0.735, 0.3]], 0.019, gold, 26);
  }

  if (role === 'knight') {
    rod('Banner pole', [0.28, 0.025, 0.14], [0.36, 0.91, 0.14], 0.016, gold);
    ell('Pole finial', [0.36, 0.925, 0.14], [0.034, 0.034, 0.034], gold, true);
    rod('Banner rail', [0.36, 0.885, 0.14], [0.625, 0.87, 0.14], 0.013, gold);
    const flag = new T.Shape();
    flag.moveTo(0, 0); flag.lineTo(0.25, -0.015); flag.lineTo(0.22, -0.325); flag.lineTo(0.1, -0.265); flag.lineTo(-0.015, -0.315); flag.closePath();
    mesh('Pennant', new T.ExtrudeGeometry(flag, { depth: 0.018, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 2 }), mat('Pennant cloth', '#6928A5'), [0.36, 0.875, 0.25]);
    const horse = new T.Shape();
    horse.moveTo(-0.05, -0.08); horse.lineTo(0.047, -0.08); horse.lineTo(0.069, 0.005); horse.quadraticCurveTo(0.077, 0.06, 0.025, 0.095); horse.lineTo(-0.004, 0.12); horse.lineTo(-0.008, 0.082); horse.lineTo(-0.059, 0.05); horse.lineTo(-0.064, 0.012); horse.lineTo(-0.015, 0.008); horse.lineTo(-0.037, -0.035); horse.closePath();
    mesh('Horse-head emblem', new T.ExtrudeGeometry(horse, { depth: 0.009, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 6 }), gold, [0.475, 0.716, 0.285]);
  }

  // role === 'pawn': the kitten itself, nothing extra.
}
