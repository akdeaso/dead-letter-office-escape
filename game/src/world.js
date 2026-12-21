// Dead Letter Office — honest combinatorial world generator.
// Scale claimed in the title is built here, not painted on:
//   12 rows x 12 columns = 144 sorting routes (pigeonholes), each with a
//   generated town name, a stamp and (sometimes) a waiting letter;
//   6 stamp colours x 6 denominations = 36 stamps;
//   12 deliverable letters are the spent resource: reading a clue by
//   lamplight, a wrong keypad code, or letting the bell ring all burn one.
export const ROWS = 12, COLS = 12;
export const ROUTE_COUNT = ROWS * COLS;            // 144
export const STAMP_COLOURS = ['crimson', 'ochre', 'teal', 'violet', 'moss', 'indigo'];
export const STAMP_VALUES = [1, 2, 3, 5, 8, 13];
export const STAMP_COUNT = STAMP_COLOURS.length * STAMP_VALUES.length; // 36
export const LETTER_COUNT = 12;
export const LOCK_COUNT = 3;
export const DIAL_SYMBOLS = ['moon', 'star', 'key', 'wave', 'bell', 'eye'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PREFIX = ['Ash', 'Briar', 'Cinder', 'Dun', 'Elm', 'Fen', 'Gull', 'Harrow', 'Ink', 'Kestrel', 'Low', 'Marsh'];
const SUFFIX = ['bourne', 'combe', 'fell', 'gate', 'haven', 'hurst', 'ley', 'mere', 'port', 'shaw', 'thorpe', 'wick'];

export function buildRoutes(seed) {
  const rnd = mulberry32(seed);
  const routes = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    routes.push({
      row: r, col: c, id: r * COLS + c + 1,
      town: PREFIX[(r + c * 5) % 12] + SUFFIX[(c + r * 7) % 12],
      stampColour: STAMP_COLOURS[Math.floor(rnd() * 6)],
      stampValue: STAMP_VALUES[Math.floor(rnd() * 6)],
      hasLetter: rnd() < 0.42,
      tilt: (rnd() - 0.5) * 0.16,
      shade: 0.82 + rnd() * 0.3,
    });
  }
  return routes;
}

export function buildStamps() {
  const stamps = [];
  for (const colour of STAMP_COLOURS) for (const value of STAMP_VALUES)
    stamps.push({ colour, value, name: `${value}d ${colour}` });
  return stamps; // 36
}

// The three clue letters hide in plain sight in the sorting wall; their
// postmark digits, read left to right, are the parcel-cage keypad code.
export function buildPuzzle(seed) {
  const rnd = mulberry32(seed * 7919 + 13);
  const holes = new Set();
  while (holes.size < 3) holes.add(Math.floor(rnd() * ROUTE_COUNT));
  const clueHoles = [...holes].sort((a, b) => a - b);
  const code = clueHoles.map(() => Math.floor(rnd() * 10));
  const dialTarget = [0, 1, 2].map(() => Math.floor(rnd() * DIAL_SYMBOLS.length));
  const homeRoute = 1 + Math.floor(rnd() * ROUTE_COUNT);
  return { clueHoles, code, dialTarget, homeRoute };
}

export function scoreRun(lettersLeft, actions, hintsBurned) {
  return Math.max(0, lettersLeft * 100 + 500 - actions * 2 - hintsBurned * 25);
}
