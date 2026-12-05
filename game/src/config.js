// WORDPATH config: one game is a walk of 8 rounds through the garden.
export const CONFIG = {
  gridSize: 6, // 6x6 letter tiles
  wallsPerRound: 5, // hedge blocks that force the word to wind
  roundsPerGame: 8, // one full walk
  secondsPerRound: 45, // time to find and trace the word
  lives: 3, // a broken path or a timeout costs one
  hintsPerRound: 1, // a hint pulses the correct start cell
  hintCost: 15, // points a hint costs
  pointsPerLetter: 10, // base points for each traced letter
  pointsPerSecondLeft: 2, // time bonus on a found word
  streakStep: 0.25, // each streak step adds 25%
  streakCap: 2, // the streak multiplier never passes x2
  // Rank titles by final score (max ~2720: 8 rounds x (80 + 90) x 2).
  ranks: [
    { at: 1800, title: 'Wordpath Master' },
    { at: 1200, title: 'Trailblazer' },
    { at: 600, title: 'Pathfinder' },
    { at: 0, title: 'Apprentice Walker' },
  ],
};

/** The rank title for a final score. */
export function rankFor(score) {
  for (const r of CONFIG.ranks) if (score >= r.at) return r.title;
  return 'Apprentice Walker';
}
