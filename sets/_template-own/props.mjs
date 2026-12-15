// Open design: you make the whole piece. Your own cat, a pixel figure, a robot, a teapot: anything
// that plays as chess. "figure": "own" in set.json means there's no Catgent here, an empty piece.
//
// props(role, side, kit) is called for each of the 12 pieces:
//   role: 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
//   side: 'moon' | 'night'   (the board adds a light or dark plinth; you can also make the sides differ)
//   kit:  { T (three.js), mat, mesh, ell, box, tube, rod, extrude, voxel }
//
// The piece stands at the origin facing +Z, y up, any size: build.mjs scales it to its role's
// height (king 1.4 … pawn 1.0) and centres it. Keep it narrow enough for its square.
// Every role must be a piece people can name at a glance, also from far away and from above.
// Pixel style: voxel(name, rows, { character: material }, { size }) turns rows of characters into
// cubes. Look at sets/sculpted/props.mjs for the other helpers.

// Bringing your own models (models/*.glb)? Then you may not need this file at all: delete it.
// If you keep it, your model is kit.model here; the example king below stays out of the way.

export default function props(role, side, kit) {
  if (kit.model) return; // a model from models/ is this piece: nothing to add (turn or add to it here if you like)
  const { T, mat, mesh, ell, box, tube, rod, extrude, voxel } = kit;
  const gold = mat('Gold', '#F3BD35', 0.48, 0.3);
  const body = mat('Body', side === 'moon' ? '#ECEBF7' : '#3B2E5A');
  const ink = mat('Ink', '#1E1630');

  if (role === 'king') {
    // TODO: your king. A pixel example: a figure with a crown, 2 layers deep.
    const front = [
      'G.G.G',
      'GGGGG',
      '.BBB.',
      '.KBK.',
      '.BBB.',
      'BBBBB',
      'BBBBB',
      'BBBBB',
    ];
    const back = front.map((r) => r.replace(/K/g, 'B'));
    voxel('King', [front, back], { G: gold, B: body, K: ink }, { size: 0.1 });
  }
  if (role === 'queen') {
    // TODO
  }
  if (role === 'rook') {
    // TODO
  }
  if (role === 'bishop') {
    // TODO
  }
  if (role === 'knight') {
    // TODO
  }
  if (role === 'pawn') {
    // TODO
  }
}
