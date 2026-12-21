// Dead Letter Office — a one-room escape game.
// Chain: find 3 postmarked letters in the 144-route sorting wall → parcel
// cage keypad (lock 1) → stamp-drawer symbol dials (lock 2) → street door
// with two keys (lock 3). Reading a clue, a wrong code, or letting the bell
// ring burns one of the 12 letters you are meant to deliver.
import { buildRoutes, buildStamps, buildPuzzle, scoreRun, LETTER_COUNT, DIAL_SYMBOLS, COLS } from './world.js';
import { drawRoom, L } from './render.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export function newState(seedValue) {
  return {
    seed: seedValue, routes: buildRoutes(seedValue), stamps: buildStamps(),
    puzzle: buildPuzzle(seedValue), stage: 0, collected: [], entry: [],
    dials: [0, 0, 0], letters: LETTER_COUNT, actions: 0, hintsBurned: 0,
    overlay: null, won: false, lost: false, score: 0, t: 0, mx: 0, my: 0,
    hoverLabel: '', hintBtn: null, keypadBtns: [], dialBtns: [],
    locksOpen: 0,
    valeLine: '“Sort fast, dear. Unsorted at the bell goes in my stove.”',
    clueLine: 'Three letters glow gold. Their postmarks, left to right, open the cage.',
    message: 'Find the 3 glowing postmarks.',
    subMessage: 'Click the sorting wall. H burns a letter for a hint. Wrong codes burn one too.',
  };
}
let st = newState(seed);

function say(message, sub) { st.message = message; if (sub) st.subMessage = sub; statusEl.textContent = message; }
function burnLetter(why) {
  st.letters--; sfx.burn();
  if (st.letters <= 0 && !st.won) { st.lost = true; st.overlay = null; say('The sack burned.', 'No letters left to deliver. Press R.'); }
  return why;
}
function act() {
  st.actions++;
  if (st.actions % 15 === 0 && !st.won && !st.lost) {
    burnLetter('bell'); sfx.bell();
    st.valeLine = '“There goes the bell — and one more letter in my stove.”';
    say('The bell rang. Vale burned a letter.', `${st.letters} letters left to deliver.`);
  }
}
function hint() {
  if (st.won || st.lost || st.letters <= 0) return;
  st.hintsBurned++; burnLetter('hint'); act();
  const hints = [
    `The glowing holes are routes ${st.puzzle.clueHoles.map(h => h + 1).join(', ')} of 144.`,
    `Cage code = postmarks ${st.puzzle.code.join('-')}. Type it on the keypad.`,
    `Drawer dials: ${st.puzzle.dialTarget.map(i => DIAL_SYMBOLS[i]).join(' · ')}.`,
    `Use both keys on the street door, home route #${st.puzzle.homeRoute}.`,
  ];
  st.clueLine = hints[Math.min(st.stage, 3)];
  say('You burned a letter to read by.', `${st.letters} left. The clue card now spells it out.`);
}
function collectLetter(idx) {
  if (st.stage !== 0 || st.collected.includes(idx)) return;
  if (!st.puzzle.clueHoles.includes(idx)) { say('Ordinary mail.', 'That one can wait for morning. Look for the gold glow.'); return; }
  st.collected.push(idx); st.collected.sort((a, b) => a - b); act(); sfx.paper();
  const digit = st.puzzle.code[st.puzzle.clueHoles.indexOf(idx)];
  if (st.collected.length === 3) {
    st.stage = 1;
    st.clueLine = `Postmarks read ${st.puzzle.code.join(' · ')} — the cage keypad wants exactly that.`;
    say('Three postmarks found.', 'Click the parcel cage keypad and enter the code.');
  } else say(`Postmark ${digit} found (${st.collected.length}/3).`, 'Two more letters glow in the wall.');
}
function pressDigit(d) {
  if (st.entry.length >= 3) return;
  st.entry.push(d); sfx.keypad();
  if (st.entry.length < 3) return;
  act();
  if (st.entry.join('') === st.puzzle.code.join('')) {
    st.stage = 2; st.locksOpen = 1; st.overlay = null; sfx.unlock();
    st.valeLine = '“The cage? Nobody opens my cage. …Take the stamp strip, then.”';
    st.clueLine = `Stamp strip reads ${st.puzzle.dialTarget.map(i => DIAL_SYMBOLS[i]).join(' · ')} — set the drawer dials.`;
    say('Lock 1 open: brass key + stamp strip.', 'Click the stamp drawer and turn its three dials.');
  } else {
    burnLetter('wrong code'); sfx.wrong(); st.entry = [];
    say('Wrong code — a letter burned.', `${st.letters} left. Postmarks, left to right.`);
  }
}
function turnDial(i) {
  st.dials[i] = (st.dials[i] + 1) % DIAL_SYMBOLS.length; act(); sfx.stamp();
  if (st.dials.every((d, j) => d === st.puzzle.dialTarget[j])) {
    st.stage = 3; st.locksOpen = 2; st.overlay = null; sfx.unlock();
    st.valeLine = '“My street key! Fine. Dawn is coming anyway, dear.”';
    st.clueLine = `Both keys fit the street door. Home route #${st.puzzle.homeRoute} of 144 is painted on it.`;
    say('Lock 2 open: street key + route crank.', 'Click the street door to escape.');
  } else say(`Dial ${i + 1}: ${DIAL_SYMBOLS[st.dials[i]]}.`, `Strip wants ${st.puzzle.dialTarget.map(x => DIAL_SYMBOLS[x]).join(' · ')}.`);
}
function tryDoor() {
  if (st.stage < 3) { say('Two keyholes, both empty.', st.stage < 2 ? 'The cage holds the first key.' : 'The stamp drawer holds the second.'); return; }
  act(); st.won = true; st.locksOpen = 3; st.score = scoreRun(st.letters, st.actions, st.hintsBurned);
  sfx.win(); say('You escaped at dawn.', `${st.letters} letters still deliverable. Score ${st.score}.`);
}
function inside(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function onClick(x, y) {
  if (st.won || st.lost) return;
  if (st.overlay === 'keypad') { const b = st.keypadBtns.find(b => inside(b, x, y)); if (b) pressDigit(b.digit); return; }
  if (st.overlay === 'dial') { const b = st.dialBtns.find(b => inside(b, x, y)); if (b) turnDial(b.dial); return; }
  if (inside(st.hintBtn, x, y)) return hint();
  const grid = L.grid;
  if (inside(grid, x, y)) {
    const col = Math.floor((x - grid.x) / (grid.w / COLS)), row = Math.floor((y - grid.y) / (grid.h / 12));
    return collectLetter(row * COLS + col);
  }
  if (inside(L.cage, x, y)) {
    if (st.stage === 1) { st.overlay = 'keypad'; st.entry = []; say('Keypad awake.', 'Enter the three postmark digits.'); }
    else say(st.stage >= 2 ? 'Cage open, parcels safe.' : 'Locked. Three postmarks first.', 'The keypad wants digits, not force.');
    return;
  }
  if (inside(L.drawer, x, y)) {
    if (st.stage === 2) { st.overlay = 'dial'; say('Three symbol dials.', 'Click each dial to turn it.'); }
    else say(st.stage >= 3 ? 'Drawer open.' : 'The dials will not turn yet.', 'A stamp strip would say which symbols.');
    return;
  }
  if (inside(L.door, x, y)) return tryDoor();
  if (inside(L.vale, x, y)) { say('Vale watches the stove.', '“Every clue costs a letter, dear. Choose well.”'); return; }
}
function hover(x, y) {
  st.mx = x; st.my = y;
  if (st.overlay || st.won || st.lost) { st.hoverLabel = ''; return; }
  st.hoverLabel =
    inside(L.grid, x, y) ? 'sorting wall — 144 routes' :
    inside(L.cage, x, y) ? 'lock 1 · parcel cage keypad' :
    inside(L.drawer, x, y) ? 'lock 2 · stamp drawer dials' :
    inside(L.door, x, y) ? 'lock 3 · street door, two keys' :
    inside(st.hintBtn, x, y) ? 'burn a letter for a hint' : '';
}
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 720 / r.height];
}
canvas.addEventListener('click', e => { const [x, y] = toGame(e); onClick(x, y); });
canvas.addEventListener('mousemove', e => { const [x, y] = toGame(e); hover(x, y); });
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') st.overlay = null;
  else if (e.key.toLowerCase() === 'r') st = newState(seed);
  else if (e.key.toLowerCase() === 'h') hint();
  else if (st.overlay === 'keypad' && /^[0-9]$/.test(e.key)) pressDigit(e.key);
  else if (st.overlay === 'dial' && /^[1-3]$/.test(e.key)) turnDial(Number(e.key) - 1);
});

// Deterministic screenshot states: ?shot=room|cage|drawer|escape&seed=7
function stageShot(name) {
  if (name === 'room') { st.actions = 2; }
  if (name === 'cage') {
    st.collected = [...st.puzzle.clueHoles]; st.stage = 1; st.actions = 6; st.letters = 11;
    st.overlay = 'keypad'; st.entry = [String(st.puzzle.code[0])];
    st.clueLine = `Postmarks read ${st.puzzle.code.join(' · ')} — the cage keypad wants exactly that.`;
    say('Three postmarks found.', 'One letter burned to read by; 11 left to deliver.');
  }
  if (name === 'drawer') {
    st.collected = [...st.puzzle.clueHoles]; st.stage = 2; st.locksOpen = 1; st.actions = 11; st.letters = 10;
    st.overlay = 'dial'; st.dials = [st.puzzle.dialTarget[0], (st.puzzle.dialTarget[1] + 2) % 6, st.puzzle.dialTarget[2]];
    st.clueLine = `Stamp strip reads ${st.puzzle.dialTarget.map(i => DIAL_SYMBOLS[i]).join(' · ')} — set the drawer dials.`;
    say('Lock 1 open: brass key + stamp strip.', 'Turn the middle dial to finish lock 2.');
  }
  if (name === 'escape') {
    st.collected = [...st.puzzle.clueHoles]; st.stage = 3; st.locksOpen = 3; st.actions = 17;
    st.letters = 10; st.hintsBurned = 1; st.won = true;
    st.score = scoreRun(st.letters, st.actions, st.hintsBurned);
    say('You escaped at dawn.', '10 of 12 letters still deliverable.');
  }
  st.t = 1200; // fixed lamp flicker / glow phase for screenshots
}
if (params.get('shot')) stageShot(params.get('shot'));

function frame(now) {
  if (!params.get('shot')) st.t = now;
  drawRoom(g, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
