// Map geometry: collision walls, gates, interactive objects and the pre-rendered ground.
import { X, Y, UNIT, WORLD_W, WORLD_H, FIELDS, ORCHARDS, ANIMALS, PRODUCTS, LANDS, MAX_ANIMALS } from './data.js';
import { canvas } from './sprites.js';

export const walls = [];
export const gates = []; // {id, kind: 'land' | 'level' | 'guardian', rect, sign}
export const roofs = []; // {rect, image, alpha}
export const plants = []; // crops and fruit trees
export const pens = {}; // animal spots and wandering bounds
export const points = []; // shops and signs
export const water = [];

const rect = (x0, x1, y0, y1) => ({ x: X(x0), y: Y(y1), w: (x1 - x0) * UNIT, h: (y1 - y0) * UNIT });
const solid = (x0, x1, y0, y1) => walls.push(rect(x0, x1, y0, y1));

const GATE = 1.9; // half width of every gate opening
const art = []; // deferred drawing jobs for the ground canvas

function fenceH(x0, x1, y, style) {
  if (x1 - x0 <= 0) return;
  solid(x0, x1, y - 0.8, y + 0.8);
  art.push(['fenceH', x0, x1, y, style]);
}
function fenceV(x, y0, y1, style) {
  solid(x - 0.5, x + 0.5, y0, y1);
  art.push(['fenceV', x, y0, y1, style]);
}
function fenceGate(x0, x1, y, gx, style) {
  fenceH(x0, gx - GATE, y, style);
  fenceH(gx + GATE, x1, y, style);
}

function addSign(x, y, text, icon) {
  points.push({ kind: 'sign', x: X(x), y: Y(y), r: 22, text, icon, gate: gates.at(-1) });
}

function layout() {
  // outer bounds and the forest on the far left
  solid(-140, 149, 77.4, 80);
  solid(-140, -138.6, -42, 80);
  solid(147.6, 149, -42, 80);
  solid(-140, -109.8, -42, 25.2);
  solid(-110, -28.5, -42, -20);

  // stone wall between the meadow and the farm
  for (const [a, b] of [[-140, -76.4], [-72.6, 149]]) { solid(a, b, 25.2, 27); art.push(['stone', a, b, 25.2, 27]); }

  // crop fields
  for (const f of FIELDS) {
    art.push(['soil', f.x0 + 1.4, f.x1 - 1.4, 9.4, 25.2]);
    fenceV(f.x1, 7.2, 25.2, 'wood');
    if (f.gate === undefined) {
      fenceV(f.x0, 7.2, 18.6, 'wood');
      fenceV(f.x0, 22.6, 25.2, 'wood');
      fenceH(f.x0, f.x1, 8, 'wood');
    } else {
      fenceV(f.x0, 7.2, 25.2, 'wood');
      fenceGate(f.x0, f.x1, 8, f.gate, 'wood');
      gates.push({ id: f.crop, kind: 'land', rect: rect(f.gate - GATE, f.gate + GATE, 7.2, 8.8) });
      addSign(f.gate, 6.4, `${LANDS[f.crop].name}: satılık. Emlakçıdan ${LANDS[f.crop].cost.toLocaleString('tr-TR')} altına alabilirsin.`, f.crop);
    }
    for (let c = 0; c < 18; c++)
      for (let r = 0; r < 8; r++)
        plants.push({ key: `${f.crop}${c * 8 + r}`, id: f.crop, x: X(f.x0 + 2.6 + c * 2), y: Y(10.2 + r * 2), seed: (c * 7 + r * 13) % 10 });
  }

  // river with a bridge on the main road
  water.push(rect(-32.8, -30.8, -42, 25.2));
  solid(-32.8, -30.8, 5.8, 7.4);
  solid(-32.8, -30.8, -1.2, 2.4);
  art.push(['river']);

  // closed pasture on the left
  fenceV(-71.6, -20, -2, 'stone');
  fenceH(-71.6, -33, -2, 'stone');
  fenceH(-30.6, -28.5, -2, 'stone');
  fenceV(-28.5, -40.5, -1.2, 'stone');

  // orchards
  fenceGate(-28.5, 97.4, -1.8, -19.4, 'stone');
  fenceGate(-28.5, 97.4, -20.9, -19.4, 'stone');
  fenceH(-28.5, 97.4, -40, 'stone');
  fenceV(97.4, -40.5, -1, 'stone');
  fenceV(97.4, 3.2, 25.2, 'stone');
  fenceGate(97.4, 132, -1.8, 109.7, 'stone');
  fenceV(132, -21, -1, 'stone');
  fenceH(97.4, 149, -20.9, 'stone');
  solid(98, 149, -42, -21);
  for (const o of ORCHARDS) {
    const { x, y } = o.gate;
    gates.push({ id: o.fruit, kind: 'level', level: o.level, rect: rect(x - GATE, x + GATE, y - 0.8, y + 0.8) });
    addSign(x, y + 1.8, `${PRODUCTS[o.fruit].name} bahçesi ${o.level}. seviyede açılır.`, o.fruit);
    for (const ry of o.rows)
      for (let c = 0; c < o.cols; c++) {
        const tx = o.x0 + c * o.step;
        const i = o.rows.indexOf(ry) * o.cols + c;
        solid(tx - 0.8, tx + 0.8, ry - 0.2, ry + 0.8);
        plants.push({ key: `${o.fruit}${i}`, id: o.fruit, tree: true, x: X(tx), y: Y(ry - 0.4), seed: i });
      }
  }
  gates.push({ id: 'guardian', kind: 'guardian', rect: rect(96.4, 98.4, -1, 3.2) });

  // barns
  for (const [id, b] of Object.entries(ANIMALS)) {
    const t = 0.6;
    art.push(['barnFloor', b]);
    solid(b.x0, b.x1, 73.6, 75.8);
    solid(b.x0, b.x0 + t, 51, 75);
    solid(b.x1 - t, b.x1, 51, 75);
    solid(b.x0, b.door - 2, 51, 53.8);
    solid(b.door + 2, b.x1, 51, 53.8);
    fenceV(b.yard[0], 39.6, 51, 'wood');
    fenceV(b.yard[1], 39.6, 51, 'wood');
    fenceGate(b.yard[0], b.yard[1], 40.4, b.gate, 'wood');
    gates.push({ id, kind: 'land', rect: rect(b.gate - GATE, b.gate + GATE, 39.6, 41.2) });
    addSign(b.gate, 38.8, `${LANDS[id].name}: satılık. Emlakçıdan ${LANDS[id].cost.toLocaleString('tr-TR')} altına alabilirsin.`, LANDS[id].icon);
    roofs.push({ rect: rect(b.x0, b.x1, 53.8, 75.8), alpha: 1, color: ['#a63a32', '#8a2c28', '#c65146'] });
    const w = b.x1 - b.x0;
    pens[id] = {
      box: rect(b.x0 + 2.5, b.x1 - 2.5, 55.5, 72),
      spots: Array.from({ length: MAX_ANIMALS }, (_, i) => ({ x: X(b.x0 + w * (0.14 + 0.24 * (i % 4))), y: Y(57.5 + 5.5 * Math.floor(i / 4)) })),
    };
  }

  // shops with a walkable interior
  for (const s of [
    { id: 'animals', x0: -123.4, x1: -104.6, y0: 42, y1: 56, door: -114.4, npc: 'rancher', name: 'Hayvan satıcısı', roof: ['#c98f2d', '#a87320', '#e2b04c'] },
    { id: 'market', x0: -109.6, x1: -90.9, y0: 11, y1: 25, door: -100.6, npc: 'market', name: 'Market', roof: ['#3a7fb0', '#2c6490', '#5a9fd0'] },
  ]) {
    art.push(['shop', s]);
    solid(s.x0, s.x1, s.y1 - 2.4, s.y1 + 0.2);
    solid(s.x0, s.x0 + 0.6, s.y0, s.y1);
    solid(s.x1 - 0.6, s.x1, s.y0, s.y1);
    solid(s.x0, s.door - 1.9, s.y0, s.y0 + 2.4);
    solid(s.door + 1.9, s.x1, s.y0, s.y0 + 2.4);
    solid(s.door - 4.5, s.door + 4.5, s.y0 + 7.2, s.y1);
    roofs.push({ rect: rect(s.x0, s.x1, s.y0 + 2.4, s.y1 + 0.2), alpha: 1, color: s.roof });
    points.push({ kind: 'shop', panel: s.id, label: s.name, icon: 'coin', npc: s.npc, x: X(s.door), y: Y(s.y0 + 6.6), r: 30, nx: X(s.door), ny: Y(s.y0 + 9.2) });
  }
  solid(-95.6, -91.9, 18.2, 20);
  points.push({ kind: 'sell', x: X(-93.8), y: Y(18), r: 26, nx: X(-93.8), ny: Y(18.2) });

  // silo
  solid(-128.6, -123.4, 46, 49);
  art.push(['silo']);

  // estate agent, wizard and shrine
  solid(-91.8, -84.8, -20.4, -17.6);
  solid(-89.2, -87.4, -17.6, -16);
  points.push({ kind: 'shop', panel: 'estate', label: 'Emlakçı', icon: 'lock', npc: 'estate', x: X(-88.3), y: Y(-15), r: 30, nx: X(-88.3), ny: Y(-16.8) });
  solid(140.6, 148, 19.6, 25.2);
  points.push({ kind: 'shop', panel: 'wizard', label: 'Büyücü', icon: 'coffee', npc: 'wizard', x: X(144.5), y: Y(19), r: 30, nx: X(144.5), ny: Y(21.8) });
  solid(140.6, 146, -18, -15.8);
  points.push({ kind: 'shop', panel: 'shrine', label: 'Tapınak', icon: 'star', x: X(143.3), y: Y(-18.4), r: 34 });
}

// ---------- ground rendering ----------

function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function renderGround(sprites) {
  const c = canvas(WORLD_W, WORLD_H);
  const g = c.getContext('2d');
  const rnd = rng(2020);
  const R = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const fill = (color, x0, x1, y0, y1) => R(color, X(x0), Y(y1), (x1 - x0) * UNIT, (y1 - y0) * UNIT);
  const scatter = (n, x0, x1, y0, y1, draw) => { for (let i = 0; i < n; i++) draw(Math.floor(X(x0) + rnd() * (x1 - x0) * UNIT), Math.floor(Y(y1) + rnd() * (y1 - y0) * UNIT), rnd()); };

  // meadow (top) and golden farmland (bottom)
  fill('#5cae4c', -140, 149, 25, 80);
  fill('#dcb455', -140, 149, -42, 25);
  const tuft = (a, b) => (x, y, r) => { R(a, x, y, 1, 3); R(a, x + 2, y - 1, 1, 4); R(a, x + 4, y, 1, 3); if (r > 0.5) R(b, x + 2, y - 1, 1, 1); };
  const patch = (color) => (x, y, r) => { const w = 8 + r * 26; R(color, x, y, w, 3); R(color, x + 3, y - 2, w - 8, 7); };
  scatter(420, -140, 146, 27, 79, patch('#55a547'));
  scatter(420, -140, 146, 27, 79, patch('#66b955'));
  scatter(1500, -139, 146, 28, 79, tuft('#3f8c3a', '#8ad468'));
  scatter(480, -140, 146, -41, 24, patch('#d4a94a'));
  scatter(420, -140, 146, -41, 24, patch('#e5c168'));
  scatter(1300, -139, 146, -41, 24, tuft('#b3872f', '#f3d98a'));
  scatter(170, -136, 145, 29, 76, (x, y, r) => {
    const petal = ['#f4f0ff', '#f07a8c', '#f6d34b', '#a98be8'][Math.floor(r * 4)];
    R('#3f8c3a', x + 1, y + 2, 1, 4); R(petal, x, y, 3, 1); R(petal, x + 1, y - 1, 1, 3); R('#f0a92e', x + 1, y, 1, 1);
  });
  scatter(90, -108, 146, -40, 24, (x, y) => { R('#8d8a80', x, y, 5, 3); R('#aeaa9c', x + 1, y - 1, 3, 2); R('#6f6c64', x, y + 3, 5, 1); });

  // stone paths
  const path = (x0, x1, y0, y1) => {
    const x = X(x0), y = Y(y1), w = (x1 - x0) * UNIT, h = (y1 - y0) * UNIT;
    R('#8f8b80', x - 1, y - 1, w + 2, h + 2);
    R('#a9a598', x, y, w, h);
    for (let yy = 0; yy < h; yy += 5)
      for (let xx = (yy / 5) % 2 ? -4 : 0; xx < w; xx += 8) {
        const sx = Math.max(0, xx), sw = Math.min(w - sx, 7 - (sx - xx)), sh = Math.min(4, h - yy);
        if (sw > 0) { const v = rnd(); R(v < 0.3 ? '#b8b4a6' : v < 0.6 ? '#a09c8f' : '#adaa9c', x + sx, y + yy, sw, sh); R('#c9c5b6', x + sx, y + yy, sw, 1); }
      }
  };
  [
    [-73.2, -70.8, 19.2, 22], [-115.6, 92, 36.6, 39.2], [-115.6, -113.2, 39.2, 43], [-75.8, -73.2, 16.4, 39],
    [-90.4, -75.8, 16.4, 19], [-90.4, -86.2, -15, 16.4], [-101.8, -90.4, 8.6, 11.2],
    [-86.2, 93.6, 2.6, 5.4], [91, 93.6, -0.8, 2.6], [93.6, 145.8, -0.8, 1.8], [143.2, 145.8, 1.8, 19.6],
    [-20.7, -18.1, -23.5, 2.6], [108.4, 111, -4, -0.8], [137, 139.6, -12, -0.8], [134, 147.4, -20, -12],
    [-21.8, -19.2, 5.4, 9], [19.8, 22.4, 5.4, 9], [61.6, 64.2, 5.4, 9], [109, 111.6, 1.8, 9],
  ].forEach((p) => path(...p));

  const post = (x, y, stone) => {
    if (stone) { R('#5d5f68', x - 1, y - 8, 7, 12); R('#8b8e99', x, y - 7, 5, 10); R('#b2b5bf', x, y - 7, 5, 2); }
    else { R('#4f2f1c', x - 1, y - 8, 6, 12); R('#8a5a30', x, y - 7, 4, 10); R('#b57c44', x, y - 7, 4, 2); }
  };
  const draw = {
    soil(x0, x1, y0, y1) {
      const x = X(x0), y = Y(y1), w = (x1 - x0) * UNIT, h = (y1 - y0) * UNIT;
      R('#7a4a2c', x, y, w, h);
      for (let yy = 2; yy < h; yy += 8) { R('#8f5a36', x + 2, y + yy, w - 4, 4); R('#a56c44', x + 2, y + yy, w - 4, 1); }
      for (let i = 0; i < w * h * 0.006; i++) R(rnd() < 0.5 ? '#693d22' : '#b07a50', x + 2 + rnd() * (w - 5), y + 2 + rnd() * (h - 4), 2, 1);
    },
    fenceH(x0, x1, y, style) {
      const stone = style === 'stone', x = X(x0), w = (x1 - x0) * UNIT, cy = Y(y);
      R(stone ? '#5d5f68' : '#4f2f1c', x, cy - 5, w, 4); R(stone ? '#9a9da8' : '#b57c44', x, cy - 4, w, 2);
      R(stone ? '#5d5f68' : '#4f2f1c', x, cy, w, 4); R(stone ? '#8b8e99' : '#a06a38', x, cy + 1, w, 2);
      for (let p = 0; p <= w - 5; p += 16) post(x + p, cy + 1, stone);
      post(x + w - 5, cy + 1, stone);
    },
    fenceV(x, y0, y1, style) {
      const stone = style === 'stone', cx = X(x), top = Y(y1), h = (y1 - y0) * UNIT;
      R(stone ? '#5d5f68' : '#4f2f1c', cx - 2, top, 4, h); R(stone ? '#9a9da8' : '#a06a38', cx - 1, top, 2, h);
      for (let p = 8; p <= h; p += 16) post(cx - 2, top + p, stone);
    },
    stone(x0, x1, y0, y1) {
      const x = X(x0), y = Y(y1), w = (x1 - x0) * UNIT, h = (y1 - y0) * UNIT;
      R('#4c4e58', x, y - 4, w, h + 4);
      for (let row = 0; row < 3; row++) for (let xx = row % 2 ? -6 : 0; xx < w; xx += 12) {
        const sx = Math.max(0, xx), sw = Math.min(w - sx, 11 - (sx - xx));
        if (sw > 0) { R(rnd() < 0.5 ? '#80838e' : '#8d909b', x + sx, y - 3 + row * 6, sw, 5); R('#a9acb7', x + sx, y - 3 + row * 6, sw, 1); }
      }
    },
    river() {
      const r = water[0];
      R('#8a6a36', r.x - 2, r.y, r.w + 4, r.h); R('#3f8fc9', r.x, r.y, r.w, r.h); R('#3479ad', r.x, r.y, 2, r.h);
      const by = Y(5.8), bh = 3.4 * UNIT;
      R('#4f2f1c', r.x - 4, by - 2, r.w + 8, bh + 4);
      for (let x = 0; x < r.w + 6; x += 5) { R('#a8703c', r.x - 3 + x, by, 4, bh); R('#c98f52', r.x - 3 + x, by, 4, 2); }
    },
    barnFloor(b) {
      const x = X(b.x0), w = (b.x1 - b.x0) * UNIT;
      fill('#c9a25a', b.yard[0], b.yard[1], 40.4, 52);
      scatter(60, b.yard[0] + 1, b.yard[1] - 2, 41.5, 51, (px, py) => R('#e2c27a', px, py, 4, 1));
      fill('#d8b566', b.x0, b.x1, 52, 75.8);
      scatter(Math.round(w * 0.9), b.x0 + 1, b.x1 - 2, 54, 73, (px, py, r) => R(r < 0.5 ? '#efd488' : '#b98f42', px, py, 4, 1));
      R('#5a2a22', x, Y(75.8), w, 18); for (let i = 0; i < w; i += 8) R('#7a3a2c', x + i + 1, Y(75.8) + 1, 6, 16);
      R('#5a2a22', x, Y(75.8), 5, 24.8 * UNIT); R('#5a2a22', x + w - 5, Y(75.8), 5, 24.8 * UNIT);
      // front wall with a doorway and windows
      const fy = Y(53.8), fh = 2.8 * UNIT, dx = X(b.door - 2) - x, dw = 32;
      for (const [a, len] of [[0, dx], [dx + dw, w - dx - dw]]) {
        R('#5a2a22', x + a, fy - 2, len, fh + 2);
        for (let i = 2; i < len - 4; i += 8) R('#a84a38', x + a + i, fy, 6, fh - 2);
        R('#f1e2c4', x + a, fy - 2, len, 2);
        const wx = x + a + Math.round(len / 2) - 8;
        R('#f1e2c4', wx, fy + 4, 16, 12); R('#58b0d8', wx + 2, fy + 6, 5, 8); R('#58b0d8', wx + 9, fy + 6, 5, 8);
      }
    },
    shop(s) {
      const x = X(s.x0), w = (s.x1 - s.x0) * UNIT, top = Y(s.y1), h = (s.y1 - s.y0) * UNIT;
      R('#8a5a38', x, top, w, h);
      for (let yy = 0; yy < h; yy += 8) { R('#9c6a44', x, top + yy, w, 7); for (let xx = (yy % 16) * 2; xx < w; xx += 32) R('#7a4c2e', x + xx, top + yy, 1, 7); }
      R('#e6d2a4', x, top, w, 18); R('#c9b07c', x, top + 16, w, 3); R('#5a3a24', x, top, w, 2);
      R('#5a3a24', x, top, 5, h); R('#5a3a24', x + w - 5, top, 5, h);
      // shelves
      for (const sx of [10, w - 34]) { R('#5a3a24', x + sx, top + 5, 24, 10); ['#d93a35', '#f6d34b', '#58b7e8', '#6cbf4b'].forEach((col, i) => R(col, x + sx + 2 + i * 5, top + 8, 4, 5)); }
      const cx = X(s.door - 4.5), cy = Y(s.y0 + 9.2);
      R('#4f2f1c', cx, cy, 72, 16); R(s.roof[0], cx + 1, cy + 5, 70, 10); R('#e8c98e', cx + 1, cy + 1, 70, 5);
      const fy = Y(s.y0 + 2.4), dx = X(s.door - 1.9) - x, dw = 3.8 * UNIT;
      for (const [a, len] of [[0, dx], [dx + dw, w - dx - dw]]) {
        R('#5a3a24', x + a, fy - 1, len, 2.4 * UNIT + 1); R('#e6d2a4', x + a + 2, fy + 1, len - 4, 2.4 * UNIT - 4);
        R('#5a3a24', x + a + len / 2 - 9, fy + 3, 18, 11); R('#58b0d8', x + a + len / 2 - 7, fy + 5, 6, 7); R('#58b0d8', x + a + len / 2 + 1, fy + 5, 6, 7);
      }
    },
    silo() {
      const x = X(-128.6), y = Y(62), w = 42, h = 16 * UNIT;
      R('#3a1a1c', x - 1, y + 10, w + 2, h - 10); R('#b0332f', x, y + 11, w, h - 12); R('#d45046', x + 4, y + 11, 8, h - 12); R('#8a2628', x + w - 9, y + 11, 9, h - 12);
      for (let i = 24; i < h; i += 16) R('#8a2628', x, y + i, w, 2);
      R('#3a1a1c', x + 3, y, w - 6, 12); R('#c5ccd3', x + 4, y + 1, w - 8, 10); R('#f1f4f6', x + 8, y + 2, 10, 3);
    },
  };
  for (const [kind, ...args] of art) draw[kind](...args);

  // estate stall, wizard's hut, duck pond
  const ex = X(-91.8), ey = Y(-17.6);
  R('#3a2418', ex, ey - 14, 56, 36); R('#2a3346', ex + 2, ey - 12, 52, 8); R('#e8c98e', ex + 2, ey + 2, 52, 5); R('#a8703c', ex + 2, ey + 7, 52, 13);
  for (let i = 0; i < 52; i += 13) R('#c23b34', ex + 2 + i, ey - 12, 7, 8);
  const wx = X(140.6), wy = Y(25.2);
  R('#2c1a44', wx, wy, 59, 45); R('#5a338c', wx + 2, wy + 2, 55, 22); R('#472770', wx + 2, wy + 2, 55, 4);
  for (const [sx, sy] of [[8, 10], [22, 7], [40, 12], [50, 8], [14, 17]]) R('#f0c24a', wx + sx, wy + sy, 2, 2);
  R('#7b4bb8', wx + 2, wy + 30, 55, 13); R('#b78fe8', wx + 2, wy + 28, 55, 4);
  for (const [i, col] of [[6, '#58d3e8'], [44, '#6cbf4b'], [50, '#f07a8c']]) { R(col, wx + i, wy + 23, 4, 5); R('#f4f0ff', wx + i + 1, wy + 21, 2, 2); }
  g.fillStyle = '#b3872f'; g.beginPath(); g.ellipse(X(-52), Y(-12), 84, 34, 0, 0, 7); g.fill();
  g.fillStyle = '#3f8fc9'; g.beginPath(); g.ellipse(X(-52), Y(-12), 80, 30, 0, 0, 7); g.fill();
  g.fillStyle = '#62b0e0'; g.beginPath(); g.ellipse(X(-54), Y(-11.2), 62, 18, 0, 0, 7); g.fill();

  // forest where the player cannot go, plus scattered meadow trees with trunks that block
  const trees = [];
  const wood = (x0, x1, y0, y1, step) => {
    for (let y = y1; y > y0; y -= step * 0.6) for (let x = x0; x < x1; x += step) trees.push([X(x + (rnd() - 0.5) * 2.4), Y(y + (rnd() - 0.5) * 1.6)]);
  };
  fill('#2f6b3a', -140, -111, -42, 24.5);
  fill('#2f6b3a', -140, -33.5, -42, -23);
  fill('#2f6b3a', 99.5, 149, -42, -23.5);
  wood(-138, -112, -44, 19.5, 4.4);
  wood(-110, -35, -44, -26.5, 4.4);
  wood(102, 149, -44, -27, 4.4);
  for (const [x, y] of [[-134, 70], [-104, 68], [-97, 60], [-130, 36], [-96, 45], [-49, 70], [-44, 47], [3, 70], [2, 43], [46, 42.5], [62, 69], [62, 43], [122, 70], [132, 60], [126, 45], [140, 70], [140, 38], [110, 34], [-50, 31], [-5, 30.5], [38, 31], [75, 30.5]]) {
    trees.push([X(x), Y(y)]);
    solid(x - 0.9, x + 0.9, y - 0.2, y + 0.9);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of trees) g.drawImage(sprites.trees[rnd() < 0.5 ? 'forest' : 'forest2'], Math.round(x - 23), Math.round(y - 56));

  for (const roof of roofs) roof.image = renderRoof(roof.rect, roof.color);
  return c;
}

function renderRoof({ w, h }, [base, dark, light]) {
  const c = canvas(Math.round(w) + 8, Math.round(h) + 6);
  const g = c.getContext('2d');
  const R = (color, x, y, rw, rh) => { g.fillStyle = color; g.fillRect(x, y, rw, rh); };
  R('#2b1b1e', 0, 0, c.width, c.height);
  R(base, 1, 1, c.width - 2, c.height - 2);
  for (let y = 1, row = 0; y < c.height - 1; y += 7, row++) {
    R(dark, 1, y + 5, c.width - 2, 2);
    for (let x = row % 2 ? 5 : 1; x < c.width - 2; x += 9) { R(dark, x, y, 1, 6); R(light, x + 1, y, 5, 1); }
  }
  R(light, 1, Math.round(c.height / 2) - 3, c.width - 2, 3);
  R(dark, 1, Math.round(c.height / 2), c.width - 2, 3);
  return c;
}

layout();
