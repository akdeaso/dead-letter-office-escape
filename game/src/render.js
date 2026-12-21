// Canvas renderer: one room, one frame. Every lock, the keypad, the clue
// letters, the keeper's intent and the inventory read at contact-sheet size.
import { ROWS, COLS, DIAL_SYMBOLS } from './world.js';

export const L = {
  grid: { x: 36, y: 118, w: 552, h: 406 },
  window: { x: 612, y: 104, w: 240, h: 142 },
  vale: { x: 612, y: 260, w: 240, h: 150 },
  desk: { x: 612, y: 424, w: 240, h: 116 },
  cage: { x: 876, y: 104, w: 196, h: 232 },
  drawer: { x: 876, y: 352, w: 196, h: 188 },
  door: { x: 1092, y: 104, w: 152, h: 436 },
  inv: { x: 36, y: 596, w: 1208, h: 104 },
};
const INK = '#f3e5c3', DIM = '#c9b18a', GOLD = '#e8b64c', RED = '#c94f3d', TEAL = '#3f8f86';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function box(g, x, y, w, h, fill, stroke, r = 8) { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
function text(g, s, x, y, size = 16, colour = INK, align = 'left', weight = '600') {
  g.fillStyle = colour; g.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
}
function wrap(g, s, x, y, w, size = 15, colour = INK, lh = 20) {
  g.font = `600 ${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (g.measureText(line + ' ' + word).width > w && line) { text(g, line, x, yy, size, colour); line = word; yy += lh; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) text(g, line, x, yy, size, colour);
  return yy;
}

export function drawRoom(g, st) {
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#241a2e'); grad.addColorStop(0.62, '#3a2430'); grad.addColorStop(1, '#1c1218');
  g.fillStyle = grad; g.fillRect(0, 0, 1280, 720);
  // floorboards
  g.fillStyle = '#4a2f22'; g.fillRect(0, 540, 1280, 56);
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2;
  for (let x = -80; x < 1320; x += 72) { g.beginPath(); g.moveTo(x, 596); g.lineTo(x + 40, 540); g.stroke(); }
  drawHud(g, st);
  drawSortingWall(g, st);
  drawWindow(g, st);
  drawVale(g, st);
  drawDesk(g, st);
  drawCage(g, st);
  drawDrawer(g, st);
  drawDoor(g, st);
  drawLampGlow(g, st);
  drawInventory(g, st);
  if (st.overlay === 'keypad') drawKeypad(g, st);
  if (st.overlay === 'dial') drawDialPanel(g, st);
  if (st.won) drawWin(g, st);
  if (st.lost) drawLose(g, st);
  if (st.hoverLabel && !st.won && !st.lost) {
    const w = g.measureText(st.hoverLabel).width + 90;
    box(g, Math.min(st.mx + 14, 1280 - w - 8), st.my + 16, w, 30, 'rgba(16,10,18,.92)', GOLD, 6);
    text(g, st.hoverLabel, Math.min(st.mx + 14, 1280 - w - 8) + 12, st.my + 37, 15, INK);
  }
}

function drawHud(g, st) {
  box(g, 0, 0, 1280, 84, 'rgba(14,9,18,.94)', null, 0);
  text(g, 'DEAD LETTER OFFICE', 36, 36, 27, GOLD, 'left', '800');
  text(g, 'every clue burns a letter you cannot deliver', 36, 62, 15, DIM, 'left', 'italic');
  text(g, '144 routes · 36 stamps · 12 letters · 3 locks', 612, 36, 17, INK, 'center', '700');
  // deliverable letters: the spent resource, as flame-lit envelopes
  for (let i = 0; i < 12; i++) {
    const x = 478 + i * 24, y = 66;
    g.save(); g.translate(x, y);
    g.fillStyle = i < st.letters ? '#f3e5c3' : '#3a2c33';
    g.fillRect(-9, -6, 18, 12);
    g.strokeStyle = i < st.letters ? GOLD : '#57434a'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-9, -6); g.lineTo(0, 2); g.lineTo(9, -6); g.stroke();
    if (i >= st.letters) { g.strokeStyle = RED; g.beginPath(); g.moveTo(-8, 6); g.lineTo(8, -7); g.stroke(); }
    g.restore();
  }
  text(g, `LOCKS ${st.locksOpen}/3`, 1244, 36, 20, st.locksOpen === 3 ? TEAL : GOLD, 'right', '800');
  text(g, `bell in ${Math.max(0, 15 - (st.actions % 15))} moves · actions ${st.actions}`, 1244, 62, 14, DIM, 'right');
  g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 84); g.lineTo(1280, 84); g.stroke();
}

function drawSortingWall(g, st) {
  const { x, y, w, h } = L.grid, cw = w / COLS, ch = h / ROWS;
  box(g, x - 10, y - 10, w + 20, h + 20, '#2c1c14', '#6b4429', 10);
  text(g, 'SORTING WALL — 144 ROUTES', x, y - 18, 14, GOLD, 'left', '800');
  for (const route of st.routes) {
    const cx = x + route.col * cw, cy = y + route.row * ch;
    const s = route.shade;
    g.fillStyle = `rgb(${Math.floor(112 * s)},${Math.floor(76 * s)},${Math.floor(50 * s)})`;
    g.fillRect(cx + 1, cy + 1, cw - 2, ch - 2);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx + 1, cy + ch - 7, cw - 2, 6);
    const idx = route.row * COLS + route.col;
    const isClue = st.puzzle.clueHoles.includes(idx) && !st.collected.includes(idx);
    if (route.hasLetter || isClue) {
      g.save(); g.translate(cx + cw / 2, cy + ch / 2); g.rotate(route.tilt);
      g.fillStyle = isClue ? '#ffe9a8' : '#e8dcc0'; g.fillRect(-15, -9, 30, 18);
      g.strokeStyle = isClue ? GOLD : '#a68d64'; g.lineWidth = isClue ? 2.5 : 1;
      g.strokeRect(-15, -9, 30, 18);
      g.beginPath(); g.moveTo(-15, -9); g.lineTo(0, 2); g.lineTo(15, -9); g.stroke();
      const stampCols = { crimson: '#c94f3d', ochre: '#d99a35', teal: '#3f8f86', violet: '#7a5fa8', moss: '#6d8f4e', indigo: '#46589e' };
      g.fillStyle = stampCols[route.stampColour]; g.fillRect(7, -8, 7, 7);
      g.restore();
      if (isClue) {
        const pulse = 0.55 + 0.45 * Math.sin(st.t / 280 + idx);
        g.strokeStyle = `rgba(232,182,76,${pulse})`; g.lineWidth = 3;
        g.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
        text(g, '?', cx + cw - 9, cy + 15, 15, GOLD, 'center', '800');
      }
    }
    if (st.collected.includes(idx)) text(g, String(st.puzzle.code[st.puzzle.clueHoles.indexOf(idx)]), cx + cw / 2, cy + ch / 2 + 7, 19, GOLD, 'center', '800');
  }
}

function drawWindow(g, st) {
  const { x, y, w, h } = L.window;
  box(g, x, y, w, h, '#1d2c52', '#6b4429', 8);
  const rndSeed = 42;
  for (let i = 0; i < 46; i++) {
    const sx = x + 12 + ((i * 53 + rndSeed) % (w - 24)), sy = y + 10 + ((i * 37) % (h - 40));
    g.fillStyle = i % 5 ? '#cfd8ff' : '#ffe9a8'; g.fillRect(sx, sy, 2, 2);
  }
  g.fillStyle = '#f3e5c3'; g.beginPath(); g.arc(x + w - 48, y + 42, 24, 0, 7); g.fill();
  g.fillStyle = '#1d2c52'; g.beginPath(); g.arc(x + w - 36, y + 34, 21, 0, 7); g.fill();
  g.strokeStyle = '#6b4429'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
  text(g, 'dawn in one bell', x + 12, y + h - 12, 14, '#cfd8ff', 'left', '700');
}

function drawVale(g, st) {
  const { x, y, w, h } = L.vale;
  box(g, x, y, w, h, '#2e1f2b', RED, 10);
  // Postmistress Vale, portrait
  g.fillStyle = '#e8c39a'; g.beginPath(); g.arc(x + 44, y + 52, 27, 0, 7); g.fill();
  g.fillStyle = '#5a3a52'; g.beginPath(); g.arc(x + 44, y + 34, 29, Math.PI, 0); g.fill();
  g.fillRect(x + 15, y + 30, 10, 42); g.fillRect(x + 63, y + 30, 10, 42);
  g.fillStyle = '#241a2e';
  g.beginPath(); g.arc(x + 34, y + 52, 3.4, 0, 7); g.arc(x + 54, y + 52, 3.4, 0, 7); g.fill();
  g.strokeStyle = '#8a4a3a'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(x + 44, y + 66, 9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillStyle = '#7a2e3a'; g.beginPath(); g.moveTo(x + 14, y + h - 8); g.lineTo(x + 30, y + 84); g.lineTo(x + 58, y + 84); g.lineTo(x + 74, y + h - 8); g.closePath(); g.fill();
  text(g, 'VALE, POSTMISTRESS', x + 86, y + 30, 13.5, GOLD, 'left', '800');
  wrap(g, st.valeLine, x + 86, y + 54, w - 98, 14.5, INK, 19);
  text(g, 'intent: burn the sack at the bell', x + 86, y + h - 12, 12, '#e8a08a');
}

function drawDesk(g, st) {
  const { x, y, w, h } = L.desk;
  box(g, x, y, w, h, '#33200f', '#6b4429', 8);
  text(g, 'CLUE IN PLAIN SIGHT', x + 14, y + 26, 13, GOLD, 'left', '800');
  wrap(g, st.clueLine, x + 14, y + 48, w - 28, 14, INK, 18);
  // burn-a-letter hint button
  const bx = x + 14, by = y + h - 38;
  box(g, bx, by, w - 28, 28, st.letters > 0 ? '#5a2418' : '#333', GOLD, 6);
  text(g, 'BURN A LETTER TO READ  [H]', x + w / 2, by + 19, 13.5, '#ffd9a0', 'center', '800');
  st.hintBtn = { x: bx, y: by, w: w - 28, h: 28 };
}

function lockBadge(g, x, y, n, open, label) {
  g.fillStyle = open ? TEAL : RED; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  text(g, open ? '✓' : String(n), x, y + 7, 18, '#fff', 'center', '800');
  text(g, label, x + 24, y + 6, 14, open ? TEAL : INK, 'left', '700');
}

function drawCage(g, st) {
  const { x, y, w, h } = L.cage, open = st.stage >= 2;
  box(g, x, y, w, h, open ? '#22382f' : '#2a2438', GOLD, 10);
  text(g, 'PARCEL CAGE', x + 14, y + 28, 16, GOLD, 'left', '800');
  lockBadge(g, x + 24, y + 56, 1, open, open ? 'cage open' : 'keypad lock');
  // parcels behind bars
  for (let i = 0; i < 5; i++) {
    const px = x + 16 + (i % 3) * 56, py = y + 82 + Math.floor(i / 3) * 58;
    box(g, px, py, 48, 42, ['#8a6a44', '#75552f', '#97754c'][i % 3], '#4a351c', 3);
    g.strokeStyle = '#4a351c'; g.beginPath(); g.moveTo(px, py + 21); g.lineTo(px + 48, py + 21); g.moveTo(px + 24, py); g.lineTo(px + 24, py + 42); g.stroke();
  }
  if (!open) {
    g.strokeStyle = 'rgba(210,200,220,.75)'; g.lineWidth = 4;
    for (let bx = x + 14; bx < x + w - 6; bx += 22) { g.beginPath(); g.moveTo(bx, y + 76); g.lineTo(bx, y + h - 44); g.stroke(); }
  } else text(g, 'brass key taken', x + w / 2, y + 150, 15, TEAL, 'center', '700');
  // keypad always visible on the cage
  box(g, x + 52, y + h - 40, 92, 30, '#14101c', GOLD, 6);
  text(g, st.stage === 1 ? 'KEYPAD ▸' : 'keypad 0-9', x + w / 2, y + h - 19, 14, GOLD, 'center', '800');
}

function drawDrawer(g, st) {
  const { x, y, w, h } = L.drawer, open = st.stage >= 3;
  box(g, x, y, w, h, open ? '#22382f' : '#33241a', GOLD, 10);
  text(g, 'STAMP DRAWER', x + 14, y + 28, 16, GOLD, 'left', '800');
  lockBadge(g, x + 24, y + 56, 2, open, open ? 'drawer open' : '3-symbol dial');
  // 36 stamps as a 6x6 sheet
  const cols = ['#c94f3d', '#d99a35', '#3f8f86', '#7a5fa8', '#6d8f4e', '#46589e'];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    g.fillStyle = cols[c]; g.fillRect(x + 20 + c * 26, y + 82 + r * 15, 21, 11);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 8px Georgia,serif'; g.textAlign = 'center';
    g.fillText(String([1, 2, 3, 5, 8, 13][r]), x + 30 + c * 26, y + 91 + r * 15);
  }
  text(g, '36 stamps · 6 × 6', x + w / 2, y + h - 10, 12.5, DIM, 'center');
}

function drawDoor(g, st) {
  const { x, y, w, h } = L.door, open = st.won;
  const grad = g.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, open ? '#f7c873' : '#3d2b4a'); grad.addColorStop(1, open ? '#ffe9a8' : '#2a1e38');
  box(g, x, y, w, h, grad, GOLD, 10);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3;
  g.strokeRect(x + 18, y + 54, w - 36, 130); g.strokeRect(x + 18, y + 210, w - 36, 130);
  text(g, 'STREET DOOR', x + w / 2, y + 34, 16, open ? '#5a3418' : GOLD, 'center', '800');
  lockBadge(g, x + 26, y + h - 58, 3, open, open ? 'escaped' : 'two keys');
  g.fillStyle = GOLD; g.beginPath(); g.arc(x + w - 30, y + h / 2, 9, 0, 7); g.fill();
  g.fillRect(x + w - 34, y + h / 2 + 8, 8, 16);
  if (open) {
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x + w / 2, y + 150, 34, 0, 7); g.fill();
    text(g, 'DAWN', x + w / 2, y + 250, 22, '#5a3418', 'center', '800');
  } else {
    text(g, `home route`, x + w / 2, y + 150, 14, DIM, 'center');
    text(g, `#${st.puzzle.homeRoute}`, x + w / 2, y + 182, 30, INK, 'center', '800');
    text(g, 'of 144', x + w / 2, y + 206, 13, DIM, 'center');
  }
}

function drawLampGlow(g, st) {
  const flicker = 0.9 + 0.1 * Math.sin(st.t / 90);
  const grad = g.createRadialGradient(732, 470, 10, 732, 470, 340 * flicker);
  grad.addColorStop(0, 'rgba(255,190,90,.20)'); grad.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = grad; g.fillRect(360, 120, 760, 560);
  g.strokeStyle = '#14101c'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(732, 84); g.lineTo(732, 132); g.stroke();
  g.fillStyle = '#e8b64c'; g.beginPath(); g.moveTo(706, 158); g.lineTo(758, 158); g.lineTo(742, 130); g.lineTo(722, 130); g.closePath(); g.fill();
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(732, 166, 11, 0, 7); g.fill();
}

const ITEM_ICONS = {
  postmark: (g, x, y) => { g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 17, 0, 7); g.stroke(); },
  brassKey: (g, x, y) => { g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(x - 12, y, 10, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 24, y); g.moveTo(x + 16, y); g.lineTo(x + 16, y + 10); g.moveTo(x + 24, y); g.lineTo(x + 24, y + 12); g.stroke(); },
  stampStrip: (g, x, y) => { ['#c94f3d', '#3f8f86', '#46589e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x - 26 + i * 19, y - 13, 16, 26); }); },
  streetKey: (g, x, y) => { g.strokeStyle = '#cfd8ff'; g.lineWidth = 5; g.beginPath(); g.arc(x - 12, y, 10, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 24, y); g.moveTo(x + 18, y); g.lineTo(x + 18, y - 11); g.stroke(); },
  crank: (g, x, y) => { g.strokeStyle = TEAL; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y - 14); g.stroke(); },
};

function drawInventory(g, st) {
  const { x, y, w, h } = L.inv;
  box(g, x, y, w, h, 'rgba(16,10,20,.96)', GOLD, 10);
  text(g, 'INVENTORY', x + 16, y + 26, 14, GOLD, 'left', '800');
  const slots = [
    ['postmark', st.collected.length ? `postmarks ${st.collected.map(i => st.puzzle.code[st.puzzle.clueHoles.indexOf(i)]).join('-') || '…'}` : 'postmarks —'],
    ['brassKey', st.stage >= 2 ? 'brass cage key' : 'brass key ?'],
    ['stampStrip', st.stage >= 2 ? 'stamp strip' : 'stamp strip ?'],
    ['streetKey', st.stage >= 3 ? 'street key' : 'street key ?'],
    ['crank', st.stage >= 3 ? 'route crank' : 'route crank ?'],
  ];
  slots.forEach(([icon, label], i) => {
    const sx = x + 16 + i * 150;
    box(g, sx, y + 36, 138, 56, 'rgba(255,240,210,.07)', 'rgba(232,182,76,.55)', 8);
    const have = i === 0 ? st.collected.length > 0 : (i < 3 ? st.stage >= 2 : st.stage >= 3);
    g.save(); if (!have) g.globalAlpha = 0.32;
    ITEM_ICONS[icon](g, sx + 69, y + 56); g.restore();
    text(g, label, sx + 69, y + 86, 12.5, have ? INK : DIM, 'center', '700');
  });
  text(g, st.message, x + 786, y + 34, 16, INK, 'left', '700');
  wrap(g, st.subMessage, x + 786, y + 60, 400, 14, DIM, 19);
}

function drawKeypad(g, st) {
  box(g, 452, 150, 376, 400, 'rgba(18,12,24,.97)', GOLD, 14);
  text(g, 'PARCEL CAGE KEYPAD', 640, 196, 22, GOLD, 'center', '800');
  wrap(g, `postmarks read left to right: ${st.collected.map(i => st.puzzle.code[st.puzzle.clueHoles.indexOf(i)]).join(' · ') || 'none yet'} — a wrong code burns a letter`, 492, 228, 296, 15, INK, 20);
  for (let i = 0; i < 3; i++) {
    box(g, 556 + i * 62, 292, 50, 58, '#241a2e', GOLD, 8);
    text(g, st.entry[i] ?? '·', 581 + i * 62, 332, 34, INK, 'center', '800');
  }
  st.keypadBtns = [];
  '1234567890'.split('').forEach((d, i) => {
    const bx = 540 + (i % 5) * 42, by = 372 + Math.floor(i / 5) * 52;
    box(g, bx, by, 36, 44, '#33241a', DIM, 7);
    text(g, d, bx + 18, by + 30, 20, INK, 'center', '800');
    st.keypadBtns.push({ x: bx, y: by, w: 36, h: 44, digit: d });
  });
  text(g, 'type digits · Esc closes', 640, 516, 14, DIM, 'center');
}

export function drawSymbol(g, name, x, y, s, colour) {
  g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = 3.5;
  if (name === 'moon') { g.beginPath(); g.arc(x, y, s, 0.6, 5.7); g.stroke(); g.beginPath(); g.arc(x + s * 0.45, y - s * 0.2, s * 0.8, 0.9, 5.4); g.stroke(); }
  else if (name === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (name === 'key') { g.beginPath(); g.arc(x - s * 0.5, y, s * 0.55, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.moveTo(x + s * 0.7, y); g.lineTo(x + s * 0.7, y + s * 0.55); g.stroke(); }
  else if (name === 'wave') { g.beginPath(); for (let i = -20; i <= 20; i += 4) g[i === -20 ? 'moveTo' : 'lineTo'](x + i * s / 20, y + Math.sin(i / 6) * s * 0.45); g.stroke(); }
  else if (name === 'bell') { g.beginPath(); g.arc(x, y - s * 0.15, s * 0.75, Math.PI, 0); g.lineTo(x + s * 0.85, y + s * 0.6); g.lineTo(x - s * 0.85, y + s * 0.6); g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y + s * 0.85, 4, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(x, y, s, s * 0.55, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, s * 0.32, 0, 7); g.fill(); }
}

function drawDialPanel(g, st) {
  box(g, 402, 150, 476, 400, 'rgba(18,12,24,.97)', GOLD, 14);
  text(g, 'STAMP DRAWER — THREE DIALS', 640, 196, 22, GOLD, 'center', '800');
  wrap(g, `stamp strip clue: ${st.puzzle.dialTarget.map(i => DIAL_SYMBOLS[i]).join(' · ')} — click a dial to turn it`, 452, 228, 376, 15, INK, 20);
  st.dialBtns = [];
  st.dials.forEach((d, i) => {
    const cx = 520 + i * 120, cy = 360;
    g.fillStyle = '#241a2e'; g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.fill();
    g.strokeStyle = d === st.puzzle.dialTarget[i] ? TEAL : GOLD; g.lineWidth = 4; g.stroke();
    drawSymbol(g, DIAL_SYMBOLS[d], cx, cy, 26, INK);
    text(g, DIAL_SYMBOLS[d], cx, cy + 78, 16, DIM, 'center', '700');
    st.dialBtns.push({ x: cx - 52, y: cy - 52, w: 104, h: 104, dial: i });
  });
  text(g, 'all three symbols open the drawer · Esc closes', 640, 516, 14, DIM, 'center');
}

function drawWin(g, st) {
  box(g, 340, 190, 600, 300, 'rgba(20,14,10,.96)', GOLD, 16);
  text(g, 'YOU ESCAPED AT DAWN', 640, 258, 34, GOLD, 'center', '800');
  wrap(g, `${st.letters} of 12 letters still deliverable · ${st.actions} actions · ${st.hintsBurned} burned to read by`, 420, 302, 440, 17, INK, 23);
  text(g, `SCORE ${st.score}`, 640, 384, 30, TEAL, 'center', '800');
  text(g, 'Vale stamps the sack RETURN TO SENDER. Press R to play again.', 640, 440, 15, DIM, 'center');
}
function drawLose(g, st) {
  box(g, 340, 190, 600, 300, 'rgba(24,10,10,.97)', RED, 16);
  text(g, 'THE SACK BURNED', 640, 258, 34, '#e8a08a', 'center', '800');
  wrap(g, 'No letters left to deliver — every clue cost one too many. The office keeps its dead letters, and you.', 420, 302, 440, 17, INK, 23);
  text(g, 'Press R to sort again.', 640, 420, 16, DIM, 'center');
}
