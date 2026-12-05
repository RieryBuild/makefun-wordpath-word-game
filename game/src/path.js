// Path logic: the traced path through the garden. Pure state machine —
// no DOM here, so the Node tests can drive it exactly like the game does.
import { CONFIG } from './config.js';
import { neighbours } from './grid.js';

/** A fresh round's path state for one garden. */
export function newPath(grid) {
  return { grid, word: grid.word, traced: [], status: 'playing', hintsLeft: CONFIG.hintsPerRound };
}

/** The next letter the path needs (or '' when the word is complete). */
export function nextLetter(path) {
  return path.traced.length < path.word.length ? path.word[path.traced.length] : '';
}

/**
 * Tap a cell. Returns what happened:
 * - { ok: true, started: true } — the path begins here (first letter).
 * - { ok: true, progress: n } — the path grows; n letters traced.
 * - { ok: true, complete: true } — the word is found.
 * - { ok: false, reason: 'wall' } — a hedge: blocked, no penalty.
 * - { ok: false, reason: 'not-start' } — not the word's first letter: the
 *   player is still searching; no penalty, the path never started.
 * - { ok: false, reason: 'break' } — not the next letter, or not adjacent:
 *   the path breaks (the caller spends a life and resets the trace).
 */
export function tap(path, index) {
  if (path.status !== 'playing') return { ok: false, reason: 'done' };
  const cell = path.grid.cells[index];
  if (!cell || cell.wall) return { ok: false, reason: 'wall' };
  if (path.traced.includes(index)) return { ok: false, reason: 'already' };
  if (path.traced.length === 0) {
    if (cell.letter !== path.word[0]) return { ok: false, reason: 'not-start' };
    path.traced = [index];
    return { ok: true, started: true, progress: 1 };
  }
  const last = path.traced[path.traced.length - 1];
  if (!neighbours(last, path.grid.size).includes(index)) return { ok: false, reason: 'break' };
  if (cell.letter !== path.word[path.traced.length]) return { ok: false, reason: 'break' };
  path.traced.push(index);
  if (path.traced.length === path.word.length) {
    path.status = 'found';
    return { ok: true, complete: true, progress: path.traced.length };
  }
  return { ok: true, progress: path.traced.length };
}

/** Spend the path's trace after a break: the garden stays, the path resets. */
export function resetTrace(path) {
  path.traced = [];
}

/** The correct start cell, for the hint button (pulses it, costs points). */
export function hintCell(path) {
  if (path.hintsLeft <= 0) return -1;
  path.hintsLeft -= 1;
  return path.grid.path[0];
}

/** Points for a found word: letters + time left, times the streak multiplier. */
export function scoreFor(wordLength, secondsLeft, streak) {
  const base = wordLength * CONFIG.pointsPerLetter + secondsLeft * CONFIG.pointsPerSecondLeft;
  const mult = Math.min(1 + Math.min(streak, 4) * CONFIG.streakStep, CONFIG.streakCap);
  return Math.round(base * mult);
}
