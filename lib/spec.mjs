// The set format, in one place. build.mjs and check.mjs both read it.
import fs from 'node:fs';
import path from 'node:path';
import { COATS } from './catgent.mjs';

export const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
export const SIDES = ['moon', 'night'];
/** Height of each piece on the board (the king is 1.4; a square is 1). */
export const HEIGHTS = { king: 1.4, queen: 1.352, rook: 1.282, bishop: 1.362, knight: 1.17, pawn: 1.008 };
/** Widest a piece may be (x or z). The board shows pieces at 0.85, so 1.2 is 1.02 squares on the board:
 *  a prop may reach just past its square's edge. Keep pieces narrower when you can. */
export const MAX_WIDTH = 1.2;
export const MAX_KB = 400; // per model
export const MAX_SET_BYTES = 3_000_000; // all 12 models together (3 MB), so the set downloads quickly on a phone
export const MAX_TRIANGLES = 60000; // per model: a ceiling, not a promise that 32 pieces run smoothly on every phone

export function readSet(id) {
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id)) throw Error(`Set id "${id}": use 2–31 lowercase letters, digits or hyphens.`);
  const file = path.resolve('sets', id, 'set.json');
  if (!fs.existsSync(file)) throw Error(`No sets/${id}/set.json. Copy sets/_template to sets/${id} to start.`);
  const set = JSON.parse(fs.readFileSync(file, 'utf8'));
  const problems = [];
  if (set.id !== id) problems.push(`"id" must be "${id}" (the folder name)`);
  for (const f of ['name', 'note', 'author', 'license']) if (!set[f] || typeof set[f] !== 'string' || set[f].includes('TODO')) problems.push(`fill in "${f}"`);
  if (set.note && set.note.length > 100) problems.push('"note": one line, 100 characters at most');
  if (set.figure !== undefined && !['catgent', 'own'].includes(set.figure)) problems.push('"figure": "catgent" (dress the Catgent) or "own" (open design: you make the whole piece)');
  if (set.figure !== 'own') for (const r of ROLES) if (!Object.hasOwn(COATS, set.coats?.[r])) problems.push(`"coats.${r}": one of ${Object.keys(COATS).join(', ')}`);
  // Optional: one line per piece, shown in the preview's Piece view.
  if (set.pieces !== undefined) for (const r of ROLES) { const t = set.pieces?.[r]; if (t !== undefined && (typeof t !== 'string' || t.length > 100 || t.includes('TODO'))) problems.push(`"pieces.${r}": one line, 100 characters at most (or leave it empty)`); }
  // Optional: who made each model you brought, when it isn't all yours. Their licence stays theirs.
  if (set.credits !== undefined) {
    if (!Array.isArray(set.credits)) problems.push('"credits": a list, one entry per model that isn\'t all yours');
    else set.credits.forEach((c, i) => {
      for (const f of ['model', 'maker', 'license']) if (typeof c?.[f] !== 'string' || !c[f] || c[f].includes('TODO')) problems.push(`"credits[${i}].${f}": fill it in`);
      if (c?.source !== undefined && typeof c.source !== 'string') problems.push(`"credits[${i}].source": a link or a note, as text`);
    });
  }
  if (problems.length) throw Error(`sets/${id}/set.json:\n  - ${problems.join('\n  - ')}`);
  return set;
}
