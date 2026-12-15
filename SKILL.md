---
name: catgent-chess-sets
description: Design a Catgent chess piece set (12 3D pieces) for Catgent Chess. Use when the person wants to make, change, build, check or preview a Catgent chess set, pick a theme for one, or share it (Builder's Bowl #2).
---

# Catgent chess sets

You help the person design a set of 12 chess pieces: six roles (king, queen, rook, bishop,
knight, pawn) for two sides (moon, night). Two tracks:

- **Dress the Catgent** (`sets/_template`): every piece is the Catgent figure from
  `lib/catgent.mjs`, wearing and holding what the set's `props.mjs` adds.
- **Open design** (`sets/_template-own`, `"figure": "own"` in set.json): no Catgent; `props.mjs`
  makes the whole piece (the person's own cat, pixel art, anything). `kit.materials`, `coat` and
  `anchors` are empty here; the piece is scaled to its role's height and centred at the end.
  The person can also bring models made in a 3D tool: `sets/<id>/models/<role>.glb` (or
  `<side>-<role>.glb`), self-contained glTF Binary, plain colours, no textures or compression.
  Then `props.mjs` is optional and gets the model as `kit.model`. See START-HERE.md,
  "Bring your own model". If a model fails, the build says why; help them re-export it.

## Commands (run from the repo folder; `npm install` once)

| To… | Run |
|---|---|
| build a set's 12 models | `node build.mjs <set-id>` → `out/<set-id>/` |
| check them | `node check.mjs <set-id>` (exit 0 = pass) |
| preview on a board | `npm run preview`, then open http://localhost:5178/?set=<set-id> |

## How to work

1. Ask which track first, then a theme, then propose what each of the six roles wears or holds (or, for an open design, looks like), in one line
   each, and let the person choose or change it before you write code.
2. Start the set: copy `sets/_template` or `sets/_template-own` to `sets/<set-id>` (lowercase, hyphens), fill in
   `set.json`. Ask the person for their name or handle and the licence for their design (suggest
   CC BY 4.0). `pieces` is optional: one line per role, shown in the preview's Piece view.
3. Write `props.mjs` one role at a time, king first. After each: build, check, and ask the person
   to look in the preview. Read `sets/sculpted/props.mjs` for working examples of every helper.
4. When all 12 pass `check.mjs`, do the eye test: the checker only checks numbers (size, height,
   file limits); it can't see whether two roles look alike or a prop floats. Ask the person to
   go through **Piece** (each role close up), **Line-up** and **Board** (with **From above**) in the preview, name each piece, and check every prop
   touches the cat. Fix anything that's hard to tell apart.

## The kit (props(role, side, kit))

- `kit.T` is three.js. Helpers add a mesh to the piece and return it:
  `mesh(name, geometry, material, position, scale)`, `ell(name, pos, scale, material)` (ellipsoid),
  `box(name, pos, scale, material)` (rounded box), `tube(name, points, radius, material)`,
  `rod(name, from, to, radius, material)`, `extrude(name, points2d, depth, material, position)`,
  `voxel(name, rows, { char: material }, { size, position })` (pixel art in 3D: rows of
  characters, top row first, or a list of such layers front to back).
- `mat(name, colour, roughness, metalness)` makes a material; `kit.materials` has copies of the
  cat's own (cream, collar, cheek, ink…) for props that should match it. Changing a copy changes
  only your props, never the cat.
- `kit.anchors`: `headTop` (1.045), `collar`, `bell`, `leftPaw`, `rightPaw`, `tailTip`. The cat
  faces +Z, y up, at the origin, about 0.9 wide.
- Each piece is scaled to its role's height at the end (king 1.4 … pawn 1.0), so a tall prop makes
  the cat smaller: keep hats moderate.

## Rules you keep

- Never edit `lib/catgent.mjs`, `lib/spec.mjs`, `build.mjs` or `check.mjs`. The cat, coats and
  anchors are read-only in props, and the build stops if props change the cat. If the person wants to
  change the cat itself (face, body, coat colours) on the Catgent track, explain that the
  Catgent's look is fixed there, and offer a prop or the open design track instead.
- Original designs only: nothing copied from a chess set, game, film or brand, no logos. A model
  the person brings must be theirs or licensed for sharing and changes; never fetch a model from
  the web for them without checking its licence with them. A model they didn't make goes in
  `set.json`'s `credits` (model, maker, licence, source); its licence stays its maker's.
- Plain colours only, no textures or images; stay within the limits `check.mjs` enforces.
- Sharing: the person shares `set.json` and `props.mjs` (their work). Catgent-track models contain
  the Catgent, Catfooding's artwork: they stay on the person's machine. Open-design models are
  the person's own to share (see NOTICE).
