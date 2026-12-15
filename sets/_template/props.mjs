// Your set: what each piece wears. The cat comes from lib/catgent.mjs and stays as it is.
//
// props(role, side, kit) is called for each of the 12 pieces:
//   role: 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
//   side: 'moon' | 'night'   (the board adds each side's plinth; you can also make the sides differ)
//   kit:  { T (three.js), mat, mesh, ell, box, tube, rod, extrude, materials, coat, anchors }
//
// The cat sits at the origin facing +Z, y up. The top of its head is kit.anchors.headTop (1.045).
// Each piece is scaled to its role's height at the end, so a tall hat makes the cat a little smaller.
// The pieces must say which is which at a glance, also from far away and from above.
// Look at sets/sculpted/props.mjs for a full example.

export default function props(role, side, kit) {
  const { T, mat, mesh, ell, box, tube, rod, extrude, materials, anchors } = kit;
  const gold = mat('Gold', '#F3BD35', 0.48, 0.3);
  const top = anchors.headTop;

  if (role === 'king') {
    // TODO: a crown. A simple start: a band and a ball on top.
    mesh('Crown band', new T.CylinderGeometry(0.14, 0.13, 0.08, 20), gold, [0, top + 0.03, 0]);
    ell('Crown top', [0, top + 0.13, 0], [0.05, 0.05, 0.05], gold);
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
  // The pawn is a kitten (its face is built in). Add something small, or leave it.
}
