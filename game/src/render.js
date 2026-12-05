// DOM rendering: start / play / end screens, the garden grid, the HUD,
// the traced path glow, and the feedback line. No game logic lives here —
// main.js owns the state, this file only turns it into a screen.
import { CONFIG, rankFor } from './config.js';

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

/** A tiny static example garden for the how-to: a 4x4 with a winding path. */
function exampleGarden() {
  const wrap = el('div', 'example');
  const letters = [
    ['G', 'A', 'R', 'D'],
    ['X', 'E', 'N', 'Q'],
    ['B', 'K', 'T', 'W'],
    ['M', 'P', 'S', 'J'],
  ];
  // The word GARDEN winds: (0,0) G -> (0,1) A -> (0,2) R -> (0,3) D -> (1,2) E -> (1,1) N.
  const path = new Set(['0,0', '0,1', '0,2', '0,3', '1,2', '1,1']);
  const walls = new Set(['2,0', '3,3']);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const key = `${r},${c}`;
      const cell = el('div', 'ex-cell' + (path.has(key) ? ' ex-path' : '') + (walls.has(key) ? ' ex-wall' : ''));
      cell.textContent = walls.has(key) ? '' : letters[r][c];
      wrap.appendChild(cell);
    }
  }
  return wrap;
}

/** Start screen: title, the twist, how to play, controls, START. */
export function renderStart(app, onStart) {
  app.innerHTML = '';
  const s = el('div', 'screen screen-start');
  s.appendChild(el('h1', 'title', 'WORDPATH'));
  s.appendChild(el('p', 'tagline', 'Find the word that winds.'));
  const how = el('div', 'howto');
  how.appendChild(el('h2', '', 'HOW TO PLAY'));
  how.appendChild(el('p', '', 'A word hides in the garden — but it never runs in a straight line. It winds around the hedges, turning at every step.'));
  how.appendChild(el('p', '', 'Tap the letters IN ORDER to trace the winding path. A wrong letter breaks the trail and costs a life. Find all 8 words before your 3 lives run out.'));
  how.appendChild(exampleGarden());
  how.appendChild(el('p', 'ex-cap', 'GARDEN winds: G → A → R → D → E → N. The dark blocks are hedges — you cannot step on them.'));
  s.appendChild(how);
  const ctl = el('div', 'controls');
  ctl.appendChild(el('p', '', 'Click or tap a letter • Arrow keys move, Enter picks • H hints the start • R restarts'));
  s.appendChild(ctl);
  const btn = el('button', 'big-btn', 'START THE WALK');
  btn.addEventListener('click', onStart);
  s.appendChild(btn);
  s.appendChild(el('p', 'foot', '8 rounds • 45 seconds a round • 3 lives • 1 hint a round'));
  app.appendChild(s);
}

/** The target word, huge, its traced letters lit teal. */
function targetWord(game) {
  const w = el('div', 'target-word');
  const traced = game.path.traced.length;
  for (let i = 0; i < game.word.length; i++) {
    const span = el('span', 'tw-letter' + (i < traced ? ' tw-lit' : ''));
    span.textContent = game.word[i];
    w.appendChild(span);
  }
  return w;
}

/** The 6x6 garden grid: letter tiles, hedge walls, the glowing traced path. */
function gardenGrid(game, onCell, cursor) {
  const g = el('div', 'garden');
  const { size, cells } = game.grid;
  const last = game.path.traced.length ? game.path.traced[game.path.traced.length - 1] : -1;
  // Reachable (adjacent) cells glow only while the word is still being
  // traced — once it is found or revealed, the outline would mislead.
  const reachable = new Set();
  if (last >= 0 && game.path.status === 'playing') {
    const r = Math.floor(last / size);
    const c = last % size;
    if (r > 0) reachable.add(last - size);
    if (r < size - 1) reachable.add(last + size);
    if (c > 0) reachable.add(last - 1);
    if (c < size - 1) reachable.add(last + 1);
  }
  cells.forEach((cell, i) => {
    const b = el('button', 'cell');
    b.type = 'button';
    b.dataset.index = String(i);
    if (cell.wall) {
      b.classList.add('wall');
      b.disabled = true;
      b.setAttribute('aria-label', 'hedge');
    } else {
      b.textContent = cell.letter;
      const order = game.path.traced.indexOf(i);
      if (order >= 0) {
        b.classList.add('traced');
        const n = el('span', 'path-num', String(order + 1));
        b.appendChild(n);
      } else if (reachable.has(i)) {
        b.classList.add('reachable');
      }
      if (game.hintCell === i) b.classList.add('hint');
      if (cursor === i) b.classList.add('cursor');
      b.addEventListener('click', () => onCell(i));
    }
    g.appendChild(b);
  });
  return g;
}

/** Play screen: HUD, timer, target, garden, hint + feedback. */
export function renderPlay(app, game, handlers) {
  app.innerHTML = '';
  const s = el('div', 'screen screen-play');
  const hud = el('header', 'hud');
  hud.appendChild(el('div', 'hud-item', `ROUND ${game.round}/${CONFIG.roundsPerGame}`));
  const score = el('div', 'hud-item');
  score.innerHTML = `SCORE <b>${game.score}</b>`;
  hud.appendChild(score);
  const streak = el('div', 'hud-item');
  streak.innerHTML = `STREAK <b>×${(1 + Math.min(game.streak, 4) * CONFIG.streakStep).toFixed(2).replace(/\.?0+$/, '')}</b>`;
  hud.appendChild(streak);
  const lives = el('div', 'hud-item lives');
  lives.textContent = '♥'.repeat(Math.max(game.lives, 0)) + '♡'.repeat(Math.max(CONFIG.lives - game.lives, 0));
  hud.appendChild(lives);
  s.appendChild(hud);
  const bar = el('div', 'timerbar');
  const fill = el('div', 'timerfill');
  fill.style.width = `${Math.max(0, (game.secondsLeft / CONFIG.secondsPerRound) * 100)}%`;
  bar.appendChild(fill);
  s.appendChild(bar);
  const target = el('div', 'target');
  target.appendChild(el('div', 'target-label', 'FIND THE WORD'));
  target.appendChild(targetWord(game));
  target.appendChild(el('div', 'target-hint', 'It winds around the hedges — never in a straight line.'));
  s.appendChild(target);
  s.appendChild(gardenGrid(game, handlers.onCell, game.cursor));
  const actions = el('div', 'actions');
  const hint = el('button', 'hint-btn', `HINT (${game.path.hintsLeft} left, −${CONFIG.hintCost} pts)`);
  hint.type = 'button';
  hint.disabled = game.path.hintsLeft <= 0;
  hint.addEventListener('click', handlers.onHint);
  actions.appendChild(hint);
  const fb = el('div', 'feedback', game.message);
  if (game.messageKind) fb.classList.add(game.messageKind);
  actions.appendChild(fb);
  s.appendChild(actions);
  app.appendChild(s);
}

/** End screen: rank, score, the words found and the ones that got away. */
export function renderEnd(app, game, onAgain) {
  app.innerHTML = '';
  const s = el('div', 'screen screen-end');
  s.appendChild(el('h1', 'title', 'THE WALK ENDS'));
  s.appendChild(el('div', 'rank', rankFor(game.score)));
  const big = el('div', 'score-big', String(game.score));
  s.appendChild(big);
  const stats = el('div', 'stats');
  stats.appendChild(el('div', 'stat', `WORDS FOUND ${game.found.length}/${CONFIG.roundsPerGame}`));
  const acc = game.attempts ? Math.round((game.correctTaps / game.attempts) * 100) : 0;
  stats.appendChild(el('div', 'stat', `ACCURACY ${acc}%`));
  stats.appendChild(el('div', 'stat', `BEST STREAK ${game.bestStreak}`));
  s.appendChild(stats);
  if (game.found.length) {
    s.appendChild(el('h2', '', 'WORDS FOUND'));
    const list = el('ul', 'wordlist');
    for (const w of game.found) {
      const li = el('li', '', w);
      list.appendChild(li);
    }
    s.appendChild(list);
  }
  if (game.missed.length) {
    s.appendChild(el('h2', '', 'THE ONES THAT GOT AWAY'));
    const list = el('ul', 'wordlist missed');
    for (const w of game.missed) {
      const li = el('li', '', w);
      list.appendChild(li);
    }
    s.appendChild(list);
  }
  const btn = el('button', 'big-btn', 'WALK AGAIN (R)');
  btn.addEventListener('click', onAgain);
  s.appendChild(btn);
  s.appendChild(el('p', 'foot', 'WORDPATH — find the word that winds.'));
  app.appendChild(s);
}

/** Update only the timer bar + the HUD score/lives between full renders. */
export function updateTimer(app, game) {
  const fill = app.querySelector('.timerfill');
  if (fill) fill.style.width = `${Math.max(0, (game.secondsLeft / CONFIG.secondsPerRound) * 100)}%`;
}
