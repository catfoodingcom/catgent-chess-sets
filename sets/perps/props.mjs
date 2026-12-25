// Perps: open-design trading-desk pieces. No logos. King first; other roles come next.
// props(role, side, kit): role king|queen|rook|bishop|knight|pawn, side moon|night.
// Piece stands at the origin facing +Z, y up; build.mjs scales it to the role height.

export default function props(role, side, kit) {
  if (kit.model) return;
  const { T, mat, mesh, ell, rod } = kit;
  const moon = side === 'moon';
  const foot = mat('Foot', moon ? '#D7EDEA' : '#14161C');
  const candle = mat('Candle', moon ? '#1DB1A8' : '#EF3E9E', 0.42, 0.08);
  const longBody = mat('Long', '#1DB1A8', 0.42, 0.08);
  const shortBody = mat('Short', '#EF3E9E', 0.42, 0.08);
  const wick = mat('Wick', moon ? '#0B2F2C' : '#F7E7F1', 0.55);
  const longWick = mat('Long wick', '#0B2F2C', 0.55);
  const shortWick = mat('Short wick', '#F7E7F1', 0.55);
  const metal = mat('Gold', '#E0B43A', 0.35, 0.45);
  const rim = mat('Rim', moon ? '#F4FFFD' : '#2A1020', 0.4, 0.1);
  const longRim = mat('Long rim', '#F4FFFD', 0.4, 0.1);
  const shortRim = mat('Short rim', '#2A1020', 0.4, 0.1);

  const sharp = (name, pos, scale, material) => mesh(name, new T.BoxGeometry(1, 1, 1), material, pos, scale);

  if (role === 'king') {
    mesh('Foot', new T.CylinderGeometry(0.26, 0.3, 0.07, 20), foot, [0, 0.035, 0]);
    rod('Lower wick', [0, 0.07, 0], [0, 0.34, 0], 0.028, wick);
    sharp('Candle body', [0, 0.58, 0], [0.46, 0.48, 0.34], candle);
    sharp('Open rim', [0, 0.35, 0], [0.48, 0.035, 0.36], rim);
    sharp('Close rim', [0, 0.81, 0], [0.48, 0.035, 0.36], rim);
    rod('Upper wick', [0, 0.83, 0], [0, 1.22, 0], 0.028, wick);
    mesh('Crown band', new T.CylinderGeometry(0.15, 0.17, 0.055, 16), metal, [0, 1.24, 0]);
    rod('Crown left', [-0.11, 1.26, 0], [-0.18, 1.44, 0.02], 0.022, metal);
    rod('Crown centre', [0, 1.26, 0], [0, 1.5, 0], 0.024, metal);
    rod('Crown right', [0.11, 1.26, 0], [0.18, 1.44, 0.02], 0.022, metal);
    ell('Crown tip left', [-0.18, 1.44, 0.02], [0.036, 0.036, 0.036], metal, true);
    ell('Crown tip centre', [0, 1.5, 0], [0.042, 0.042, 0.042], metal, true);
    ell('Crown tip right', [0.18, 1.44, 0.02], [0.036, 0.036, 0.036], metal, true);
  }

  if (role === 'queen') {
    mesh('Foot', new T.CylinderGeometry(0.3, 0.34, 0.07, 20), foot, [0, 0.035, 0]);
    // Long candle on the left, short candle on the right, joined at the waist.
    rod('Long lower wick', [-0.16, 0.07, 0], [-0.16, 0.3, 0], 0.024, longWick);
    sharp('Long body', [-0.16, 0.58, 0], [0.28, 0.56, 0.26], longBody);
    sharp('Long open', [-0.16, 0.31, 0], [0.29, 0.025, 0.27], longBody);
    sharp('Long close', [-0.16, 0.85, 0], [0.29, 0.025, 0.27], longBody);
    rod('Long upper wick', [-0.16, 0.87, 0], [-0.16, 1.28, 0], 0.024, longWick);

    rod('Short lower wick', [0.16, 0.07, 0], [0.16, 0.38, 0], 0.024, shortWick);
    sharp('Short body', [0.16, 0.58, 0], [0.28, 0.4, 0.26], shortBody);
    sharp('Short open', [0.16, 0.39, 0], [0.29, 0.025, 0.27], shortBody);
    sharp('Short close', [0.16, 0.77, 0], [0.29, 0.025, 0.27], shortBody);
    rod('Short upper wick', [0.16, 0.79, 0], [0.16, 1.12, 0], 0.024, shortWick);

    sharp('Waist', [0, 0.58, 0], [0.12, 0.1, 0.18], metal);
    rod('Tiara rail', [-0.16, 1.3, 0], [0.16, 1.14, 0], 0.016, metal);
    ell('Tiara tip left', [-0.16, 1.3, 0], [0.032, 0.032, 0.032], metal, true);
    ell('Tiara tip right', [0.16, 1.14, 0], [0.032, 0.032, 0.032], metal, true);
  }

  if (role === 'rook') {
    const core = mat('Book core', moon ? '#D7EDEA' : '#1A1C24');
    mesh('Foot', new T.CylinderGeometry(0.3, 0.34, 0.07, 20), foot, [0, 0.035, 0]);
    sharp('Book base', [0, 0.12, 0], [0.5, 0.1, 0.5], core);
    const layers = [
      [0.24, 0.46, longBody],
      [0.38, 0.42, shortBody],
      [0.52, 0.46, longBody],
      [0.66, 0.42, shortBody],
      [0.8, 0.46, longBody],
    ];
    layers.forEach(([y, w, material], i) => {
      sharp(`Book layer ${i}`, [0, y, 0], [w, 0.12, w], material);
    });
    sharp('Book cap', [0, 0.92, 0], [0.5, 0.08, 0.5], core);
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      sharp('Crenel', [x, 1.04, z], [0.12, 0.16, 0.12], metal);
    }
    sharp('Bid notch', [-0.18, 1.04, 0], [0.1, 0.12, 0.1], longBody);
    sharp('Ask notch', [0.18, 1.04, 0], [0.1, 0.12, 0.1], shortBody);
  }

  if (role === 'bishop') {
    mesh('Foot', new T.CylinderGeometry(0.24, 0.28, 0.07, 20), foot, [0, 0.035, 0]);
    rod('Lower wick', [0, 0.07, 0], [0, 0.28, 0], 0.024, wick);
    sharp('Candle body', [0, 0.52, 0], [0.3, 0.48, 0.26], candle);
    sharp('Open rim', [0, 0.29, 0], [0.32, 0.028, 0.28], rim);
    sharp('Close rim', [0, 0.75, 0], [0.32, 0.028, 0.28], rim);
    rod('Upper wick', [0, 0.77, 0], [0, 0.94, 0], 0.022, wick);
    mesh('Mitre collar', new T.CylinderGeometry(0.08, 0.09, 0.04, 12), metal, [0, 0.95, 0]);
    rod('Mitre left', [0, 0.96, 0], [-0.13, 1.34, 0], 0.028, metal);
    rod('Mitre right', [0, 0.96, 0], [0.13, 1.34, 0], 0.028, metal);
    ell('Mitre tip left', [-0.13, 1.34, 0], [0.034, 0.034, 0.034], metal, true);
    ell('Mitre tip right', [0.13, 1.34, 0], [0.034, 0.034, 0.034], metal, true);
    rod('Trend staff', [-0.26, 0.2, 0.15], [0.28, 0.88, 0.15], 0.018, metal);
    ell('Staff low', [-0.26, 0.2, 0.15], [0.03, 0.03, 0.03], candle, true);
    ell('Staff high', [0.28, 0.88, 0.15], [0.03, 0.03, 0.03], candle, true);
  }

  if (role === 'knight') {
    mesh('Foot', new T.CylinderGeometry(0.26, 0.3, 0.07, 20), foot, [0, 0.035, 0]);
    // L-shaped taker: upright stem, then a leap across the spread.
    sharp('Stem', [-0.12, 0.48, -0.04], [0.2, 0.82, 0.2], candle);
    sharp('Leap', [0.08, 0.82, 0.1], [0.42, 0.18, 0.2], candle);
    const head = mesh('Arrow head', new T.ConeGeometry(0.13, 0.22, 4), metal, [0.38, 0.82, 0.1]);
    head.rotation.z = -Math.PI / 2;
    head.rotation.y = Math.PI / 4;
    sharp('Leap collar', [0.02, 0.82, 0.1], [0.06, 0.2, 0.22], metal);
    rod('Fill wick', [-0.12, 0.89, -0.04], [-0.12, 1.08, -0.04], 0.022, wick);
    ell('Fill tip', [-0.12, 1.08, -0.04], [0.03, 0.03, 0.03], metal, true);
  }

  if (role === 'pawn') {
    mesh('Foot', new T.CylinderGeometry(0.22, 0.26, 0.07, 20), foot, [0, 0.035, 0]);
    rod('Lower wick', [0, 0.07, 0], [0, 0.22, 0], 0.02, wick);
    sharp('Lot body', [0, 0.42, 0], [0.28, 0.4, 0.24], candle);
    sharp('Open rim', [0, 0.23, 0], [0.3, 0.024, 0.26], rim);
    sharp('Close rim', [0, 0.61, 0], [0.3, 0.024, 0.26], rim);
    rod('Upper wick', [0, 0.63, 0], [0, 0.78, 0], 0.02, wick);
    ell('Lot bead', [0, 0.84, 0], [0.07, 0.07, 0.07], metal, true);
  }
}
