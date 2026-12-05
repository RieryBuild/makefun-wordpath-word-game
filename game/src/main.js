// WORDPATH bootstrap: the game state, the round loop, input (mouse +
// keyboard), the timer, and the ?shot= scenes. render.js paints; path.js
// judges each tap; this file runs the walk.
import { CONFIG } from './config.js';
import { WORDS, pickWord } from './words.js';
import { mulberry32 } from './random.js';
import { genGrid } from './grid.js';
import { newPath, tap, resetTrace, hintCell, scoreFor } from './path.js';
import { renderStart, renderPlay, renderEnd, updateTimer } from './render.js';
import { sound } from './sound.js';
import { shotState } from './shots.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  screen: 'start',
  round: 0,
  score: 0,
  lives: CONFIG.lives,
  streak: 0,
  bestStreak: 0,
  secondsLeft: CONFIG.secondsPerRound,
  word: '',
  grid: null,
  path: null,
  found: [],
  missed: [],
  attempts: 0,
  correctTaps: 0,
  message: '',
  messageKind: '',
  cursor: -1,
  hintCell: -1,
  usedWords: [],
  rng: mulberry32((Date.now() ^ 0x5f3759df) >>> 0),
  timerId: null,
  advancing: false,
};

function clearTimer() {
  if (game.timerId !== null) { clearInterval(game.timerId); game.timerId = null; }
}

function startTimer() {
  clearTimer();
  game.timerId = setInterval(() => {
    if (game.screen !== 'play' || game.advancing) return;
    game.secondsLeft -= 1;
    updateTimer(app, game);
    if (game.secondsLeft <= 0) onTimeout();
  }, 1000);
}

function draw() {
  if (game.screen === 'start') renderStart(app, startGame);
  else if (game.screen === 'play') renderPlay(app, game, { onCell, onHint });
  else renderEnd(app, game, startGame);
  window.__shotReady = true;
}

function startGame() {
  clearTimer();
  game.screen = 'play';
  game.round = 0;
  game.score = 0;
  game.lives = CONFIG.lives;
  game.streak = 0;
  game.bestStreak = 0;
  game.found = [];
  game.missed = [];
  game.attempts = 0;
  game.correctTaps = 0;
  game.usedWords = [];
  game.rng = mulberry32((Date.now() ^ 0x5f3759df) >>> 0);
  sound.start();
  nextRound();
}

function nextRound() {
  game.advancing = false;
  game.round += 1;
  if (game.round > CONFIG.roundsPerGame || game.lives <= 0) { endGame(); return; }
  // A fresh word each round, never repeated within one walk.
  let word = pickWord(game.rng);
  let guard = 0;
  while (game.usedWords.includes(word) && guard < 50) { word = pickWord(game.rng); guard += 1; }
  game.usedWords.push(word);
  game.word = word;
  game.grid = genGrid(word, game.rng, CONFIG.gridSize, CONFIG.wallsPerRound);
  game.path = newPath(game.grid);
  game.secondsLeft = CONFIG.secondsPerRound;
  game.cursor = -1;
  game.hintCell = -1;
  game.message = 'Find the word — it winds around the hedges.';
  game.messageKind = '';
  startTimer();
  draw();
}

function endGame() {
  clearTimer();
  game.screen = 'end';
  game.advancing = false;
  draw();
}

function onCell(index) {
  if (game.screen !== 'play' || game.advancing) return;
  game.attempts += 1;
  const res = tap(game.path, index);
  if (res.ok) {
    game.correctTaps += 1;
    if (res.complete) {
      const pts = scoreFor(game.word.length, game.secondsLeft, game.streak);
      game.score += pts;
      game.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      game.found.push(game.word);
      game.message = `WORD FOUND! +${pts} — the trail glows.`;
      game.messageKind = 'good';
      sound.found();
      game.advancing = true;
      draw();
      setTimeout(() => { if (game.screen === 'play') nextRound(); }, 1400);
      return;
    }
    sound.tick();
    game.message = `${game.word.slice(0, res.progress).split('').join(' ')} … ${res.progress} of ${game.word.length} letters on the trail.`;
    game.messageKind = '';
    draw();
    return;
  }
  if (res.reason === 'wall') {
    game.message = 'A hedge blocks the way — you cannot step there.';
    game.messageKind = 'warn';
    draw();
    return;
  }
  if (res.reason === 'not-start') {
    game.message = `Not the start — the word begins with ${game.word[0]}.`;
    game.messageKind = 'warn';
    draw();
    return;
  }
  if (res.reason === 'already') {
    game.message = 'Already on the trail — follow it forward.';
    game.messageKind = 'warn';
    draw();
    return;
  }
  if (res.reason === 'break') {
    game.lives -= 1;
    game.streak = 0;
    sound.break();
    resetTrace(game.path);
    if (game.lives <= 0) {
      game.missed.push(game.word);
      game.message = 'The trail breaks — and the walk ends.';
      game.messageKind = 'bad';
      game.advancing = true;
      draw();
      setTimeout(() => { if (game.screen === 'play') endGame(); }, 1400);
      return;
    }
    game.message = 'Not the path — the trail breaks! One life lost.';
    game.messageKind = 'bad';
    draw();
    return;
  }
  draw();
}

function onHint() {
  if (game.screen !== 'play' || game.advancing || game.path.hintsLeft <= 0) return;
  const idx = hintCell(game.path);
  if (idx < 0) return;
  game.score = Math.max(0, game.score - CONFIG.hintCost);
  game.hintCell = idx;
  game.message = `Hint: the word starts at the glowing stone (−${CONFIG.hintCost} pts).`;
  game.messageKind = 'warn';
  draw();
  setTimeout(() => {
    game.hintCell = -1;
    if (game.screen === 'play' && !game.advancing) draw();
  }, 2200);
}

function onTimeout() {
  if (game.screen !== 'play' || game.advancing) return;
  game.lives -= 1;
  game.streak = 0;
  game.missed.push(game.word);
  sound.timeout();
  // Reveal the word's true path so the player sees where it wound.
  game.path.traced = [...game.grid.path];
  game.path.status = 'revealed';
  game.message = `Time's up — the word was ${game.word}.`;
  game.messageKind = 'bad';
  game.advancing = true;
  draw();
  setTimeout(() => {
    if (game.screen !== 'play') return;
    if (game.lives <= 0 || game.round >= CONFIG.roundsPerGame) endGame();
    else nextRound();
  }, 1800);
}

// Keyboard: arrows move the cursor, Enter/Space picks, H hints, R restarts.
document.addEventListener('keydown', (e) => {
  if (shot) return; // screenshots stay deterministic
  if (e.key === 'Enter' && game.screen === 'start') { e.preventDefault(); startGame(); return; }
  if ((e.key === 'Enter' || e.key === 'r' || e.key === 'R') && game.screen === 'end') { e.preventDefault(); startGame(); return; }
  if (game.screen !== 'play' || game.advancing) return;
  const size = CONFIG.gridSize;
  if (e.key === 'h' || e.key === 'H') { e.preventDefault(); onHint(); return; }
  if (e.key === 'r' || e.key === 'R') { e.preventDefault(); startGame(); return; }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (game.cursor < 0) game.cursor = 0;
    const r = Math.floor(game.cursor / size);
    const c = game.cursor % size;
    if (e.key === 'ArrowUp' && r > 0) game.cursor -= size;
    if (e.key === 'ArrowDown' && r < size - 1) game.cursor += size;
    if (e.key === 'ArrowLeft' && c > 0) game.cursor -= 1;
    if (e.key === 'ArrowRight' && c < size - 1) game.cursor += 1;
    draw();
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && game.cursor >= 0) {
    e.preventDefault();
    onCell(game.cursor);
  }
});

// Playtest + screenshot handle: the state and the verbs that drive it.
window.__wordpath = { game, startGame, nextRound, onCell, onHint, onTimeout };
window.__shotReady = false;

if (shot) {
  // A deterministic screenshot scene: no timer, no input, just the render.
  const state = shotState(shot);
  Object.assign(game, state);
  if (state.screen === 'play' || state.screen === 'end') game.screen = state.screen;
  else game.screen = 'start';
  draw();
} else {
  draw();
}
