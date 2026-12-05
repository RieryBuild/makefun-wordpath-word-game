// Grid generation: hide the target word on a winding path through the
// garden, ring it with hedge walls, and fill the rest with decoy letters.
// The word never runs in a straight line — the walls force it to wind.
import { randomLetter, shuffle } from './random.js';

/** Orthogonal neighbours (up/down/left/right, never diagonal) of a cell. */
export function neighbours(index, size) {
  const r = Math.floor(index / size);
  const c = index % size;
  const out = [];
  if (r > 0) out.push(index - size);
  if (r < size - 1) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c < size - 1) out.push(index + 1);
  return out;
}

/**
 * Grow one winding path of `length` cells: a random self-avoiding walk.
 * Restarts from scratch when the walk dead-ends (a 6x6 garden almost
 * always finds one in a handful of tries). A path must TURN at least
 * twice — a word that runs straight is a word search, not a wordpath,
 * so straight or single-turn walks are grown again.
 */
function growPath(length, size, rng) {
  const dirOf = (a, b) => {
    if (b === a - size) return 'up';
    if (b === a + size) return 'down';
    if (b === a - 1) return 'left';
    return 'right';
  };
  for (let attempt = 0; attempt < 200; attempt++) {
    const start = Math.floor(rng() * size * size);
    const path = [start];
    const seen = new Set([start]);
    let stuck = false;
    while (path.length < length) {
      const open = neighbours(path[path.length - 1], size).filter((n) => !seen.has(n));
      if (open.length === 0) { stuck = true; break; }
      const next = open[Math.floor(rng() * open.length)];
      path.push(next);
      seen.add(next);
    }
    if (stuck) continue;
    let turns = 0;
    for (let i = 2; i < path.length; i++) {
      if (dirOf(path[i - 2], path[i - 1]) !== dirOf(path[i - 1], path[i])) turns += 1;
    }
    if (turns >= 2) return path;
  }
  // Fallback (never reached on a 6x6 for words of 5-8): a winding row.
  return Array.from({ length }, (_, i) => (i < 3 ? i : 6 + (i - 3)));
}

/**
 * Build one round's garden for `word`: the word's letters sit on the
 * winding path, `walls` hedge blocks sit off the path, and every other
 * cell holds a random decoy letter.
 */
export function genGrid(word, rng, size = 6, walls = 5) {
  const path = growPath(word.length, size, rng);
  const cells = Array.from({ length: size * size }, () => ({ letter: '', wall: false, pathIndex: -1 }));
  path.forEach((cell, i) => {
    cells[cell].letter = word[i];
    cells[cell].pathIndex = i;
  });
  // Hedges: off the path, so they never block the word itself.
  const offPath = shuffle(
    cells.map((_, i) => i).filter((i) => cells[i].pathIndex === -1),
    rng,
  );
  for (let i = 0; i < Math.min(walls, offPath.length); i++) cells[offPath[i]].wall = true;
  // Decoys: every remaining cell gets a random letter.
  for (const cell of cells) {
    if (cell.pathIndex === -1 && !cell.wall) cell.letter = randomLetter(rng);
  }
  return { size, word, cells, path };
}

/** Check a generated garden: the path spells the word, is contiguous and adjacent, and no wall sits on it. */
export function validateGrid(grid) {
  const { size, word, cells, path } = grid;
  if (path.length !== word.length) return `path length ${path.length} != word length ${word.length}`;
  for (let i = 0; i < path.length; i++) {
    if (cells[path[i]].letter !== word[i]) return `path[${i}] holds ${cells[path[i]].letter}, expected ${word[i]}`;
    if (cells[path[i]].wall) return `path[${i}] is a wall`;
    if (cells[path[i]].pathIndex !== i) return `path[${i}] pathIndex is ${cells[path[i]].pathIndex}`;
    if (i > 0 && !neighbours(path[i - 1], size).includes(path[i])) return `path[${i}] is not adjacent to path[${i - 1}]`;
  }
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i].wall && cells[i].letter === '') return `cell ${i} is empty and not a wall`;
    if (cells[i].wall && cells[i].letter !== '') return `wall cell ${i} holds a letter`;
  }
  const wallCount = cells.filter((c) => c.wall).length;
  if (wallCount === 0) return 'no walls in the garden';
  return null; // valid
}
