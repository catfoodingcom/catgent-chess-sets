# Catgent Chess sets

Design your own chess piece set for **Catgent Chess** with your coding agent: twelve 3D pieces
that play on the real board in [Catgent OS](https://app.catfooding.com/device?screen=chess).

Two ways to play:

- **Dress the Catgent.** The Catgent is every piece; your set is what each one wears and carries:
  the king's crown, the queen's tiara, the rook's castle, the bishop's mitre, the knight's banner,
  something for the kitten pawn. The quickest start.
- **Open design.** Make the whole piece yourself: your own cat, a pixel figure, or something that
  isn't a cat at all. Build it in code with your agent, or bring models you made in a 3D tool
  (Blender or similar) as `.glb` files.

**Start here: [START-HERE.md](START-HERE.md).** This is Builder's Bowl #2.

```
lib/catgent.mjs      the Catgent figure (don't change it) and the shape helpers
lib/spec.mjs         the set format: roles, heights, limits
sets/sculpted/       the example set (Sculpted Catgents)
sets/_template/      copy this to dress the Catgent
sets/_template-own/  copy this for an open design (your own figure)
build.mjs            node build.mjs <set>   → out/<set>/*.glb
check.mjs            node check.mjs <set>   → does it pass?
serve.mjs, preview/  npm run preview        → see it on a board
```

Code: Apache-2.0. The Catgent figure is Catfooding's artwork; an open design is all yours. See
[NOTICE](NOTICE).
