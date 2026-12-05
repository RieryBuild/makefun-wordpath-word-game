// Screenshot scenes (?shot=start|play|traced|end): deterministic states
// the playtest photographs, so the cover and the three small shots are
// real renders of the game's own code, never staged by hand.
import { CONFIG } from './config.js';
import { genGrid } from './grid.js';
import { newPath, scoreFor } from './path.js';
import { mulberry32 } from './random.js';

function baseGame(seed) {
  const rng = mulberry32(seed);
  return {
    screen: 'play',
    round: 1,
    score: 0,
    lives: CONFIG.lives,
    streak: 0,
    bestStreak: 0,
    secondsLeft: CONFIG.secondsPerRound,
    found: [],
    missed: [],
    attempts: 0,
    correctTaps: 0,
    message: 'Find the word — it winds around the hedges.',
    messageKind: '',
    cursor: -1,
    hintCell: -1,
    rng,
  };
}

/** One round's garden for a fixed word and seed. */
function roundState(game, word, seed, tracedCount, message, messageKind) {
  const rng = mulberry32(seed);
  game.grid = genGrid(word, rng, CONFIG.gridSize, CONFIG.wallsPerRound);
  game.word = word;
  game.path = newPath(game.grid);
  game.path.traced = game.grid.path.slice(0, tracedCount);
  game.message = message;
  game.messageKind = messageKind;
  return game;
}

/** The deterministic state for a ?shot= scene. */
export function shotState(shot) {
  if (shot === 'start') return { screen: 'start' };
  if (shot === 'play') {
    const g = baseGame(20261205);
    g.round = 2;
    g.score = 180;
    g.streak = 1;
    g.bestStreak = 1;
    g.secondsLeft = 28;
    g.correctTaps = 6;
    g.attempts = 7;
    g.found = ['GARDEN'];
    g.cursor = -1;
    return roundState(g, 'FLOWER', 77, 3, 'F L O … 3 of 6 letters on the trail.', '');
  }
  if (shot === 'traced') {
    const g = baseGame(20261205);
    g.round = 3;
    g.score = 320;
    g.streak = 2;
    g.bestStreak = 2;
    g.secondsLeft = 31;
    g.correctTaps = 14;
    g.attempts = 15;
    g.found = ['GARDEN', 'FLOWER'];
    g.cursor = -1;
    const pts = scoreFor(6, 31, 2);
    g.score += pts;
    return roundState(g, 'BRIDGE', 91, 6, `WORD FOUND! +${pts} — the trail glows.`, 'good');
  }
  if (shot === 'end') {
    const g = baseGame(20261205);
    g.screen = 'end';
    g.score = 1240;
    g.streak = 0;
    g.bestStreak = 3;
    g.found = ['GARDEN', 'FLOWER', 'BRIDGE', 'CASTLE', 'RIVER'];
    g.missed = ['ELEPHANT', 'BANANA', 'TURTLE'];
    g.attempts = 40;
    g.correctTaps = 34;
    return g;
  }
  return { screen: 'start' };
}
