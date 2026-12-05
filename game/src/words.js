// WORDPATH word list: common English words, 5-8 letters.
// Every word is placed by the grid generator on a winding path; the list is
// the content pool, and each word replays on many different grids, so the
// effective content is the list times the procedural layouts.
export const WORDS = [
  // 5 letters (90)
  'APPLE', 'BEACH', 'BREAD', 'BRICK', 'BRUSH', 'CHAIR', 'CHESS', 'CLOUD',
  'COACH', 'COAST', 'DANCE', 'EAGLE', 'EARTH', 'FLAME', 'FROST', 'GRAPE',
  'GRASS', 'GREEN', 'HEART', 'HONEY', 'HORSE', 'HOUSE', 'JUICE', 'KOALA',
  'LEMON', 'LIGHT', 'MAGIC', 'MAPLE', 'MANGO', 'MARCH', 'MONEY', 'MOUSE',
  'MUSIC', 'NIGHT', 'OCEAN', 'PAINT', 'PAPER', 'PARTY', 'PEACH', 'PIANO',
  'PIZZA', 'PLANT', 'PRIDE', 'QUEEN', 'QUIET', 'RIVER', 'ROBIN', 'ROCKY',
  'ROUND', 'ROYAL', 'SCALE', 'SHARK', 'SHEEP', 'SHORE', 'SLEEP', 'SMILE',
  'SNAKE', 'SNOWY', 'SPACE', 'SPICE', 'SPOON', 'SPORT', 'STONE', 'STORM',
  'SUGAR', 'SUNNY', 'TABLE', 'TIGER', 'TOAST', 'TOOTH', 'TOWER', 'TRAIN',
  'TRUCK', 'TRUTH', 'TULIP', 'UNDER', 'VIVID', 'VOICE', 'WATER', 'WHALE',
  'WHEAT', 'WHITE', 'WINDY', 'WINGS', 'WITCH', 'WOMAN', 'WORLD', 'WORTH',
  'YOUTH', 'ZEBRA',
  // 6 letters (140)
  'BANANA', 'BASKET', 'BATTLE', 'BEAUTY', 'BRIDGE', 'BRIGHT', 'BUTTER',
  'CAMERA', 'CANDLE', 'CASTLE', 'CHEESE', 'CIRCLE', 'CLEVER', 'COFFEE',
  'COOKIE', 'COPPER', 'CORNER', 'COTTON', 'DANGER', 'DESERT', 'DOCTOR',
  'DRAGON', 'ENGINE', 'FAMILY', 'FATHER', 'FELLOW', 'FLOWER', 'FOREST',
  'FRIEND', 'FROZEN', 'GARDEN', 'GENTLE', 'GOLDEN', 'GUITAR', 'HARBOR',
  'HEALTH', 'HEAVEN', 'HIDDEN', 'HOCKEY', 'HONEST', 'HUNTER', 'INSECT',
  'ISLAND', 'JACKET', 'JUNGLE', 'KITTEN', 'LADDER', 'LAWYER', 'LETTER',
  'LIQUID', 'LISTEN', 'LITTLE', 'LIZARD', 'MAGNET', 'MARKET', 'MASTER',
  'MEADOW', 'MIRROR', 'MONKEY', 'MOTHER', 'MOTION', 'NATURE', 'NEEDLE',
  'NICKEL', 'ORANGE', 'OXYGEN', 'PALACE', 'PENCIL', 'PEOPLE', 'PEPPER',
  'PICNIC', 'PIRATE', 'PLANET', 'PLENTY', 'POCKET', 'POETRY', 'POLICE',
  'POTATO', 'POWDER', 'PRAISE', 'PRINCE', 'PRISON', 'PUZZLE', 'RABBIT',
  'RANGER', 'REASON', 'RIBBON', 'ROCKET', 'RUBBER', 'SADDLE', 'SALMON',
  'SCHOOL', 'SEASON', 'SECRET', 'SENTRY', 'SHADOW', 'SHOULD', 'SILVER',
  'SISTER', 'SLEEPY', 'SMOOTH', 'SOCCER', 'SPIDER', 'SPIRIT', 'SPRING',
  'SQUARE', 'STATUE', 'STREAM', 'STREET', 'STRING', 'STRONG', 'SUMMER',
  'SUNSET', 'SUPPER', 'TEMPLE', 'TENNIS', 'TICKET', 'TOMATO', 'TRAVEL',
  'TROPHY', 'TUNNEL', 'TURKEY', 'TURTLE', 'VALLEY', 'VELVET', 'VIOLIN',
  'VOYAGE', 'WALNUT', 'WANDER', 'WARMTH', 'WEALTH', 'WEAPON', 'WINDOW',
  'WINTER', 'WISDOM', 'WIZARD', 'WONDER', 'WORKER', 'YELLOW', 'ZIPPER',
  // 7 letters (25)
  'BALLOON', 'BANQUET', 'BATTERY', 'BEDROOM', 'BICYCLE', 'BLANKET',
  'BRAVERY', 'BROTHER', 'CABINET', 'CAPTAIN', 'CATFISH', 'CEILING',
  'CENTURY', 'CHICKEN', 'COCONUT', 'COMFORT', 'COMPASS', 'CONCERT',
  'COUNTRY', 'COURAGE', 'CRYSTAL', 'CURTAIN', 'DESKTOP', 'DIAMOND',
  'DOLPHIN',
  // 8 letters (15)
  'BUILDING', 'CARRIAGE', 'DAUGHTER', 'ELEPHANT', 'GRATEFUL', 'HOMEWORK',
  'HOSPITAL', 'KANGAROO', 'KEYBOARD', 'LAUGHTER', 'LOLLIPOP', 'MAGAZINE',
  'MIDNIGHT', 'MOUNTAIN', 'SUNSHINE',
];

/** Pick a word of the given length band from the list, using the seeded rng. */
export function pickWord(rng, minLen = 5, maxLen = 8) {
  const pool = WORDS.filter((w) => w.length >= minLen && w.length <= maxLen);
  return pool[Math.floor(rng() * pool.length)];
}
