# Catgent Chess sets

Design your own chess piece set for **Catgent Chess** with your coding agent: twelve 3D pieces
that play on the real board in [Catgent OS](https://app.catfooding.com/device?screen=chess).

The Catgent stays the Catgent. Your set is what each piece wears and carries: the king's crown,
the queen's tiara, the rook's castle, the bishop's mitre, the knight's banner, and something for
the kitten pawn.

**Start here: [START-HERE.md](START-HERE.md).** This is Builder's Bowl #2.

```
lib/catgent.mjs      the Catgent figure (don't change it)
lib/spec.mjs         the set format: roles, heights, limits
sets/sculpted/       the example set (Sculpted Catgents)
sets/_template/      copy this to start yours
build.mjs            node build.mjs <set>   → out/<set>/*.glb
check.mjs            node check.mjs <set>   → does it pass?
serve.mjs, preview/  npm run preview        → see it on a board
```

Code: Apache-2.0. The Catgent figure is Catfooding's artwork; see [NOTICE](NOTICE).
