# Start here: design a Catgent chess set

Builder's Bowl #2. With your coding agent, design twelve 3D chess pieces for Catgent Chess and
see them on a board in your browser. No wallet, no chain, nothing to pay.

## You need

- Node.js 20 or newer
- A coding agent that can read files and run commands on your machine (Claude Code, Codex or
  similar). A chat-only assistant can explain the steps but can't build the pieces.
- A browser, to preview your set.

## The quickest start

Open your agent and paste this:

> Clone https://github.com/catfoodingcom/catgent-chess-sets into a new folder for it (suggest
> where first). Then read START-HERE.md and SKILL.md and walk me through designing my own
> Catgent chess set. Start by asking me which track (dress the Catgent, or open design) and a
> theme. Keep going on your own; stop only when you
> need my answer or my choice between designs.

This repository is public, so cloning needs no GitHub account.

## The steps

1. **Get the kit.** `git clone https://github.com/catfoodingcom/catgent-chess-sets`, then
   `npm install` in the folder. Or use the green **Code** button, then **Download ZIP**.
2. **See the example.** `node build.mjs sculpted`, then `npm run preview` and open the address it
   prints. That's the Sculpted Catgents set, the one in the app today. Drag to turn the board.
3. **Pick a track and a theme.**
   - **Dress the Catgent:** the Catgent is every piece; you design what each wears and holds.
     Space crew, kitchen, samurai, deep sea, your city… anything that gives six roles six clearly
     different things.
   - **Open design:** you design the whole piece. Your own take on a cat, a pixel set, robots,
     teapots: anything that still plays as chess. The `voxel` helper makes pixel art in 3D. Or
     bring your own models: see "Bring your own model" below.
4. **Start your set.** Copy `sets/_template` (dress the Catgent) or `sets/_template-own` (open
   design) to `sets/<your-set-id>` and fill in `set.json`: name, a one-line note, you, the licence
   for your design, and for the Catgent track a coat for each role.
5. **Design the pieces.** Ask your agent to write `props.mjs` piece by piece, king first. Build
   and preview after each one.
6. **Check it.** `node check.mjs <your-set-id>` until all 12 pass.
7. **Look from far and from above.** In the preview, press **From above** and **Line-up**. Can you
   tell every piece apart at a glance? That's the real test.
8. **Share it.** See below.

## The challenge

Make a set where **every piece reads at a glance**, from the side and from above, and **the
theme holds all six roles together**.

You've done it when `check.mjs` passes, and someone who hasn't seen your set can name each piece
on the board in the preview without help. The checker only checks numbers; that second part,
plus every prop touching the cat, is yours to check by eye (**Line-up** and **From above**).

## Rules

- **Dress the Catgent track: the Catgent stays the Catgent.** `lib/catgent.mjs` is fixed: the
  face, the body, the coats. Your set changes what's around the cat: hats, crowns, props in its
  paws, things on its back, materials and colours of those props.
- **Open design track: anything goes** that plays as chess, as long as it's yours.
- **Your own design:** not copied from any chess set, game, film or brand, and no one else's
  characters.
- **One look per role,** and the two sides (Moon and Night) stand on light and dark plinths the
  board adds. You can make the sides differ too.
- **Light enough:** under 400 KB and 60,000 triangles a piece, 3 MB for all twelve, plain
  colours, no textures.

## Bring your own model (open design)

Made your pieces in Blender or another 3D tool? Put them in your set folder as glTF Binary files:

```
sets/<your-set-id>/models/king.glb         one model for both sides
sets/<your-set-id>/models/moon-king.glb    or one per side (this wins over king.glb)
```

and `"figure": "own"` in `set.json`. `props.mjs` is optional: if you have one, your model is
`kit.model` there, to turn, move or add to. The build scales each piece to its role's height and
centres it, so any size works. Stand it on y = 0, facing +Z, y up (Blender's glTF export does the
axis change for you).

- **Plain colours only:** materials, no textures or images. Vertex colours are left out.
  Kept from each material: colour, roughness, metalness, glow, see-through and two-sided.
- **One self-contained .glb,** no compression (no Draco or meshopt), no instancing. Under 25 MB
  and a million triangles to load; the built piece must still pass `check.mjs` (400 KB, 60,000
  triangles), and the build warns as soon as a model is over that.
- **Kept as it stands:** no animation or rig.
- **`props.mjs`:** the open-design template's example king stays out when a model is there; delete
  the file if you don't need it.

### From Blender, step by step

1. Model one piece, facing the front view (Blender's −Y; the export turns it to +Z). Size and
   position don't matter: the build stands it on the board and scales it.
2. Give it materials with a plain **Base Color** (no image textures). Apply modifiers you want
   kept; use **Decimate** if it's heavy.
3. Select only that piece. **File → Export → glTF 2.0**: Format **glTF Binary (.glb)**, Include → Limit to
   **Selected Objects**, Mesh **Apply Modifiers**, Compression **off**, Animation **off**.
4. Save it as `sets/<your-set-id>/models/king.glb` (or `moon-king.glb` for one side).
5. `node build.mjs <your-set-id>`, then `npm run preview`. Fix, export again, repeat.

Building with only some pieces done is normal: the build skips the empty roles and the preview
shows what's there ("not designed yet"). `check.mjs` fails until all 12 are in; once they are, a
failure there is a real problem to fix (size, height, triangles).

### Someone else's model

A model you didn't make needs a licence that lets you share it and change it, and you keep its
maker's name and licence with it. Your set's `license` covers your own work; theirs stays theirs.
List each one in `set.json`:

```json
"credits": [
  { "model": "models/knight.glb", "maker": "A. Maker", "license": "CC BY 4.0", "source": "https://…" },
  { "model": "models/rook.glb", "maker": "B. Maker", "license": "CC0" }
]
```

Keep any licence or notice file that came with a model next to it in `models/`.

## Share it

Open a pull request on this repository adding your `sets/<your-set-id>/` folder (`set.json`,
`props.mjs` and any `models/`), with a screenshot of your board. Catgent-track models contain the Catgent and
stay on your machine; an open design's models are yours to share. Or
bring it to the next Catfooding meetup. Chosen sets go into Catgent OS, where players install
them next to the game.

## If something stops

The scripts say what's wrong and what to do. A props.mjs error names the line; `check.mjs` names
the piece and the problem. Ask your agent to fix it and build again.
