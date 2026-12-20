// All artwork is original and drawn by code at startup; the game ships no image assets besides icons.
const INK = '#2b1b1e';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Small drawing helper bound to a canvas: rect, disc, pixel list, diagonal line. */
function pen(g) {
  const R = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  return {
    R,
    D(c, cx, cy, rx, ry = rx) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
          if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) R(c, x, y);
    },
    P(c, ...pts) { for (let i = 0; i < pts.length; i += 2) R(c, pts[i], pts[i + 1]); },
    L(c, x0, y0, x1, y1, w = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) R(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
    },
  };
}

function outline(c, color) {
  const g = c.getContext('2d');
  const { width: w, height: h } = c;
  const src = g.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
}

export function sprite(w, h, draw, ink = INK) {
  const c = canvas(w, h);
  draw(pen(c.getContext('2d')));
  if (ink) outline(c, ink);
  return c;
}

function flip(c) {
  const o = canvas(c.width, c.height);
  const g = o.getContext('2d');
  g.translate(c.width, 0);
  g.scale(-1, 1);
  g.drawImage(c, 0, 0);
  return o;
}

// ---------- characters (18x28, feet at the bottom centre) ----------

const LOOKS = {
  player: { hat: 'straw', hatC: ['#d9b23c', '#b08a26', '#8c3b2a'], skin: '#e8c79a', shade: '#c99c6f', hair: '#6b4226', shirt: '#9c5c3a', shirt2: '#7a4429', pants: '#2f95a3', pants2: '#23727f', shoe: '#f1ead8' },
  farmer: { hat: 'straw', hatC: ['#c98f2d', '#9c6b1e', '#5b7a3a'], skin: '#dcc29a', shade: '#b99468', hair: '#8d8d8d', shirt: '#bb6f6a', shirt2: '#935350', pants: '#86b9c4', pants2: '#63919c', shoe: '#e9e2d0', beard: '#b9b3a6' },
  garden: { hat: 'cap', hatC: ['#7dbb3a', '#5b8f27', '#4a7720'], skin: '#d9c08c', shade: '#b5935f', hair: '#4e6b24', shirt: '#7e6391', shirt2: '#5f4a70', pants: '#5d7258', pants2: '#465843', shoe: '#e9e2d0' },
  keeper: { hat: 'cap', hatC: ['#b8e02a', '#8eb31c', '#6f8f15'], skin: '#f0b9ac', shade: '#cc8f82', hair: '#7b5a2c', shirt: '#2fae55', shirt2: '#218041', pants: '#3382c9', pants2: '#27649c', shoe: '#2b2b33' },
  guardian: { hat: 'helmet', hatC: ['#9aa3ad', '#6c7580', '#b03a32'], skin: '#c7a988', shade: '#9d8163', hair: '#3a3a3a', shirt: '#4f6a58', shirt2: '#394e41', pants: '#6a747c', pants2: '#4d555c', shoe: '#33363b', spear: true },
  market: { hat: 'cap', hatC: ['#3aa0d8', '#2a78a5', '#f3f0e4'], skin: '#eac59c', shade: '#c79b6d', hair: '#8a5524', shirt: '#f3f0e4', shirt2: '#cfcab8', pants: '#3a5a86', pants2: '#2b4467', shoe: '#33363b' },
  rancher: { hat: 'straw', hatC: ['#b03a32', '#832923', '#f0c24a'], skin: '#e9bb92', shade: '#c48e62', hair: '#e0b040', shirt: '#e8c65a', shirt2: '#bd9c3b', pants: '#7a4a2e', pants2: '#5c3721', shoe: '#33261e' },
  estate: { hat: 'none', hatC: [], skin: '#d8b48c', shade: '#b08a62', hair: '#a7a7ad', shirt: '#2a3346', shirt2: '#1d2433', pants: '#2a3346', pants2: '#1d2433', shoe: '#15181f', tie: '#c23b34', glasses: '#58d3e8' },
  wizard: { hat: 'wizard', hatC: ['#7b4bb8', '#5a338c', '#f0c24a'], skin: '#e6c5a8', shade: '#bd9677', hair: '#f0f0f4', shirt: '#7b4bb8', shirt2: '#5a338c', pants: '#5a338c', pants2: '#472770', shoe: '#33223f', beard: '#f0f0f4' },
};

function drawHat({ R }, k, dir) {
  const [a, b, band] = k.hatC;
  if (k.hat === 'straw') {
    R(a, 5, 2, 8, 4); R(b, 5, 2, 8, 1); R(band, 5, 5, 8, 1); R(a, 2, 6, 14, 1); R(b, 2, 7, 14, 1);
  } else if (k.hat === 'cap') {
    R(a, 5, 3, 8, 4); R(b, 5, 6, 8, 1);
    if (dir === 'side') R(b, 12, 6, 4, 1); else if (dir === 'down') R(b, 4, 7, 10, 1);
  } else if (k.hat === 'helmet') {
    R(a, 4, 3, 10, 5); R(b, 4, 7, 10, 1); R('#c5ccd3', 6, 4, 3, 1); R(band, 8, 1, 2, 3);
  } else if (k.hat === 'wizard') {
    R(a, 8, 0, 3, 2); R(a, 7, 2, 4, 2); R(a, 6, 4, 6, 2); R(band, 6, 5, 6, 1); R(b, 3, 6, 12, 2); R(band, 8, 2);
  } else {
    R(k.hair, 5, 4, 8, 3); R('#c9c9cf', 6, 4, 4, 1);
  }
}

// frame: 0 idle, 1-2 walking, 3 reaching, 4 drinking
function character(k, dir, frame) {
  return sprite(18, 28, (p) => {
    const { R } = p;
    const bob = frame === 1 || frame === 2 ? 1 : 0;
    // legs
    const step = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    if (dir === 'side') {
      R(k.pants2, 7 - step, 20, 3, 5 - Math.abs(step)); R(k.shoe, 7 - step * 2, 25 - Math.abs(step), 4, 1);
      R(k.pants, 8 + step, 20, 3, 5); R(k.shoe, 8 + step, 25, 4, 1);
    } else {
      R(k.pants, 5, 20, 3, step === 1 ? 4 : 5); R(k.shoe, 5, step === 1 ? 24 : 25, 3, 1);
      R(k.pants2, 10, 20, 3, step === -1 ? 4 : 5); R(k.shoe, 10, step === -1 ? 24 : 25, 3, 1);
      R(k.pants, 5, 19, 8, 2);
    }
    // torso
    if (dir === 'side') { R(k.shirt, 6, 13, 6, 7); R(k.shirt2, 6, 13, 1, 7); R(k.shirt2, 6, 19, 6, 1); }
    else { R(k.shirt, 5, 13, 8, 7); R(k.shirt2, 5, 19, 8, 1); R(k.shirt2, 12, 13, 1, 7); }
    if (k.tie && dir !== 'up') { R('#f1ead8', 8, 13, 2, 3); R(k.tie, 8, 14, 1, 4); }
    // head
    if (dir === 'side') {
      R(k.skin, 5, 7, 8, 6); R(k.hair, 5, 7, 2, 4); R(k.skin, 13, 10); R('#fff', 10, 9, 2, 2); R(INK, 11, 9, 1, 2); R(k.shade, 7, 12, 6, 1);
      if (k.glasses) { R(k.glasses, 9, 9, 4, 2); R(INK, 11, 9, 1, 1); }
      if (k.beard) R(k.beard, 8, 11, 5, 3);
    } else if (dir === 'down') {
      R(k.skin, 4, 7, 10, 6); R(k.hair, 4, 7, 1, 3); R(k.hair, 13, 7, 1, 3); R(INK, 6, 9, 1, 2); R(INK, 11, 9, 1, 2); R(k.shade, 8, 11, 2, 1);
      if (k.glasses) { R(k.glasses, 5, 9, 3, 2); R(k.glasses, 10, 9, 3, 2); R(INK, 6, 9); R(INK, 11, 9); }
      if (k.beard) { R(k.beard, 5, 11, 8, 3); R(k.beard, 6, 14, 6, 1); R(k.shade, 8, 11, 2, 1); }
    } else { R(k.hair, 4, 7, 10, 5); R(k.shade, 6, 12, 6, 1); }
    drawHat(p, k, dir);
    // arms
    if (dir === 'side') {
      if (frame === 3) { R(k.shirt2, 9, 15, 5, 2); R(k.skin, 14, 15, 2, 2); }
      else if (frame === 4) { R(k.shirt2, 9, 14, 4, 2); R(k.skin, 13, 12, 2, 3); R('#f1ead8', 14, 10, 3, 3); }
      else { R(k.shirt2, 8 - step * 2, 14, 2, 5); R(k.skin, 8 - step * 2, 19, 2, 1); }
    } else if (frame === 4) {
      R(k.shirt2, 3, 14, 2, 5); R(k.skin, 3, 19, 2, 1); R(k.shirt2, 12, 14, 2, 2);
      if (dir === 'down') { R(k.skin, 10, 12, 2, 2); R('#f1ead8', 8, 11, 3, 3); }
    } else {
      const reach = frame === 3 ? 2 : 0;
      R(k.shirt2, 3, 14, 2, 5 - bob + reach); R(k.skin, 3, 19 - bob + reach, 2, 1);
      R(k.shirt2, 13, 14, 2, 5 - bob + reach); R(k.skin, 13, 19 - bob + reach, 2, 1);
    }
    if (k.spear) { R('#7a5230', 15, 5, 1, 21); R('#c5ccd3', 15, 2, 1, 4); R('#9aa3ad', 14, 4, 3, 1); }
  });
}

function characterSet(k) {
  const set = {};
  for (const dir of ['down', 'up', 'side']) set[dir] = [0, 1, 2, 3, 4].map((f) => character(k, dir, f));
  set.left = set.side.map(flip);
  set.right = set.side;
  return set;
}

// ---------- crops: [sprout, half grown, ripe], anchored at the bottom centre ----------

const sprout = (a, b) => sprite(16, 10, ({ R, P }) => { R(a, 7, 4, 2, 5); P(b, 5, 3, 6, 4, 10, 3, 9, 4, 5, 4, 10, 4); }, null);

function crops() {
  const G = '#3f8f3a', G2 = '#2c6b30', G3 = '#6cbf4b';
  const wheat = (h, a, b, ears) => sprite(16, 26, ({ R }) => {
    [1, 3, 5, 8, 10, 12, 14].forEach((x, i) => {
      const top = 25 - h + [4, 1, 3, 0, 2, 1, 4][i];
      R(i % 2 ? a : b, x, top, 1, 25 - top);
      if (ears) { R('#f7dc6a', x - 1, top, 2, 5); R('#d9a92e', x, top + 1, 1, 4); R('#fff0a0', x - 1, top); }
    });
  }, null);
  const corn = (h, cobs) => sprite(16, 30, ({ R, L }) => {
    const top = 29 - h;
    R(G2, 7, top, 2, h);
    for (let y = top + 3, i = 0; y < 27; y += 5, i++) { L(i % 2 ? G : G3, 7, y + 2, 2, y - 1, 1); L(i % 2 ? G3 : G, 8, y + 3, 13, y, 1); R(G, 4, y + 1, 3, 1); R(G, 9, y + 2, 3, 1); }
    if (cobs) { R('#e9c84a', 6, top - 2, 1, 3); R('#e9c84a', 9, top - 2, 1, 3); R('#f7d84f', 10, 12, 3, 6); R('#fff09a', 10, 13, 1, 3); R(G3, 10, 17, 3, 2); R('#f7d84f', 3, 16, 3, 6); R('#fff09a', 4, 17, 1, 3); R(G3, 3, 21, 3, 2); }
  }, cobs ? '#234f27' : null);
  const bush = (r, ripe) => sprite(18, 18, ({ R, D, P }) => {
    const y = 15 - r;
    D(G2, 9, y + 1, r + 1, r); D(G, 9, y, r, r - 1); D(G3, 7, y - 1, r / 2, r / 2.5);
    if (ripe) { P('#f3ecff', 6, 4, 12, 5, 9, 8); P('#f0c24a', 7, 4, 12, 6); R('#b98243', 3, 13, 5, 3); R('#d9a566', 4, 13, 2, 1); R('#b98243', 10, 14, 5, 2); R('#d9a566', 11, 14, 2, 1); }
  }, ripe ? '#234f27' : null);
  const sunflower = (h, bloom) => sprite(18, 30, ({ R, D, L }) => {
    const top = 29 - h;
    R(G, 8, top, 2, h); L(G3, 8, 22, 4, 19, 2); L(G2, 9, 25, 13, 21, 2);
    if (bloom) {
      D('#e79a1f', 9, 8, 7.2); D('#fbcf3a', 9, 7.5, 6.4);
      for (let a = 0; a < 8; a++) R('#e79a1f', Math.round(8.5 + Math.cos(a * 0.785 + 0.4) * 5.4), Math.round(7 + Math.sin(a * 0.785 + 0.4) * 5.4));
      D('#5d3620', 9, 7.5, 3.6); D('#7d4c2a', 8.5, 7, 2);
    } else D(G3, 9, top + 1, 3);
  }, bloom ? '#5a3a14' : null);
  const melon = (r, ripe) => sprite(18, 18, ({ R, D, L }) => {
    L(G2, 2, 15, 15, 14, 1); D(G, 3, 12, 2.5); D(G3, 15, 11, 2.5);
    if (r) { D(ripe ? '#e8a23c' : '#6fae4e', 9, 15 - r, r); D(ripe ? '#f6c65e' : '#8cc766', 8, 14 - r, r * 0.65); if (ripe) for (const x of [5, 9, 13]) R('#c97f28', x, 15 - r - 4, 1, 8); R(G2, 8, 15 - r * 2 - 1, 2, 2); }
  }, ripe ? '#5a3a14' : null);
  return {
    wheat: [sprout(G3, '#9fd65e'), wheat(13, '#7fb04a', '#9cc455', false), wheat(21, '#d2a233', '#b9861f', true)],
    corn: [sprout(G, G3), corn(15, false), corn(25, true)],
    potato: [sprout(G, G3), bush(5, false), bush(7, true)],
    sunflower: [sprout(G, G3), sunflower(16, false), sunflower(21, true)],
    melon: [sprout(G, G3), melon(3, false), melon(6, true)],
  };
}

// ---------- trees (46x60) ----------

function tree(dark, mid, light, seed) {
  return sprite(46, 60, ({ R, D }) => {
    R('#5d3a22', 19, 38, 8, 19); R('#7d5232', 20, 38, 4, 18); R('#5d3a22', 16, 55, 14, 3); R('#7d5232', 18, 55, 5, 2);
    const blobs = [[23, 22, 19, 19], [12, 28, 10, 11], [34, 28, 10, 11], [23, 35, 13, 8]];
    for (const b of blobs) D(dark, ...b);
    for (const [x, y, rx, ry] of blobs) D(mid, x - 1, y - 2, rx - 2, ry - 3);
    let s = seed;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 15, x = Math.round(21 + Math.cos(a) * r), y = Math.round(20 + Math.sin(a) * r);
      const c = y + x < 42 ? light : dark;
      R(c, x, y, 3, 1); R(c, x + 1, y - 1, 1, 1);
    }
  }, '#1b3326');
}

export const FRUIT_SPOTS = [[11, 26], [23, 17], [34, 28]];

// ---------- animals (facing right) ----------

function animals() {
  const chicken = (step) => sprite(20, 18, ({ R, D }) => {
    R('#e59a2e', 8 - step, 14, 1, 3); R('#e59a2e', 12 + step, 14, 1, 3);
    D('#f4ead8', 9.5, 10.5, 6.5, 4.5); R('#f4ead8', 2, 5, 3, 5); R('#dccbb0', 5, 10, 6, 3); R('#f4ead8', 6, 9, 5, 2);
    D('#f4ead8', 14, 6, 3); R('#d6372f', 12, 1, 4, 2); R('#d6372f', 16, 8, 1, 2); R('#e59a2e', 17, 6, 2, 1); R(INK, 15, 5);
  });
  const duck = (step) => sprite(22, 18, ({ R, D }) => {
    R('#e8902a', 8 - step, 14, 2, 3); R('#e8902a', 12 + step, 14, 2, 3);
    D('#8d6b46', 9.5, 11, 7.5, 4); R('#8d6b46', 1, 7, 3, 3); D('#c2a071', 9, 10, 5, 2.4); R('#4a7fb5', 7, 12, 4, 1);
    R('#f1ead8', 13, 8, 4, 1); D('#2f8a4e', 15.5, 5, 3.2); R('#4cb06b', 14, 3, 2, 1); R('#f0b43a', 18, 5, 3, 2); R(INK, 16, 4);
  });
  const cow = (step) => sprite(36, 28, ({ R, D }) => {
    R('#d9d2c4', 6 + step, 20, 3, 6); R('#d9d2c4', 22 - step, 20, 3, 6); R('#f6f1e6', 10 - step, 20, 3, 6); R('#f6f1e6', 18 + step, 20, 3, 6);
    for (const x of [6 + step, 22 - step, 10 - step, 18 + step]) R('#4a3430', x, 25, 3, 1);
    R('#f6f1e6', 4, 9, 22, 11); R('#d9d2c4', 4, 18, 22, 2); R('#f0a6a6', 12, 19, 5, 2);
    D('#5a3a32', 9, 12, 4, 3); D('#5a3a32', 18, 14, 4.5, 3); R('#5a3a32', 22, 9, 4, 3); R('#5a3a32', 2, 9, 2, 8);
    R('#f6f1e6', 24, 5, 8, 10); R('#5a3a32', 24, 5, 3, 5); R('#f0b4ac', 28, 11, 6, 4); R('#9c5f5c', 32, 12); R(INK, 29, 8, 1, 2); R('#e6d6a8', 25, 2, 2, 3); R('#e6d6a8', 30, 2, 2, 3); R('#5a3a32', 21, 6, 3, 2);
  });
  const goat = (step) => sprite(30, 26, ({ R, D }) => {
    for (const [x, c] of [[6 + step, '#b98a4e'], [17 - step, '#b98a4e'], [9 - step, '#d9ab66'], [14 + step, '#d9ab66']]) { R(c, x, 17, 2, 7); R('#4a3430', x, 23, 2, 1); }
    R('#e2b873', 4, 9, 17, 9); R('#c49a58', 4, 16, 17, 2); R('#f3d9a4', 6, 10, 8, 3); R('#e2b873', 2, 7, 3, 3); R('#f0a6a6', 11, 17, 4, 2);
    R('#e2b873', 18, 6, 4, 7); R('#f3d9a4', 20, 4, 7, 6); R('#c49a58', 18, 5, 3, 2); R('#e8b5a0', 25, 8, 2, 2); R(INK, 23, 6); R('#8d8272', 19, 1, 2, 4); R('#8d8272', 22, 1, 2, 3); R('#f7f1e0', 22, 10, 2, 4);
    D('#f3d9a4', 9, 12, 3, 1.5);
  });
  const out = {};
  for (const [id, f] of Object.entries({ chicken, duck, cow, goat })) {
    const right = [f(0), f(1)];
    out[id] = { right, left: right.map(flip) };
  }
  return out;
}

// ---------- 16x16 icons ----------

function hoe(a, b, light) {
  return sprite(18, 18, ({ R, L, P }) => {
    L('#7a4a24', 3, 14, 11, 6, 2); L('#a56a38', 3, 14, 11, 6, 1);
    R(a, 9, 2, 5, 3); R(a, 12, 4, 4, 5); R(b, 13, 7, 3, 2); P(light, 10, 2, 11, 2, 13, 4);
  });
}

function icons() {
  const round = (base, light, dark, stem) => sprite(18, 18, ({ R, D }) => {
    D(dark, 9, 10, 6.5); D(base, 8.5, 9.5, 5.8); D(light, 7, 7.5, 2); stem(R);
  });
  const leafStem = (R) => { R('#5d3a22', 8, 2, 1, 3); R('#4fa845', 9, 2, 4, 2); };
  const bottle = (body, shade, cap, label) => sprite(18, 18, ({ R }) => {
    R(cap, 6, 2, 6, 3); R(body, 7, 5, 4, 2); R(body, 4, 7, 10, 9); R(shade, 11, 7, 3, 9); R('#ffffff', 5, 8, 1, 5); label(R);
  });
  const egg = (a, b, c) => sprite(18, 18, ({ D }) => { D(b, 9, 9.5, 5, 6.5); D(a, 8.5, 9, 4.2, 5.7); D(c, 7.5, 7, 1.6, 2.2); });
  return {
    wheat: sprite(18, 18, ({ R, L }) => {
      L('#b9861f', 4, 16, 12, 5); L('#b9861f', 8, 16, 9, 4);
      for (const [x, y] of [[11, 2], [9, 5], [13, 4], [6, 4], [8, 1], [12, 8], [6, 8]]) { R('#f2cf55', x, y, 2, 3); R('#d9a92e', x + 1, y + 1, 1, 2); }
      R('#c23b34', 6, 12, 4, 1);
    }),
    corn: sprite(18, 18, ({ R, D, L }) => { D('#f7d84f', 10, 7, 3.6, 6); for (let y = 2; y < 12; y += 2) R('#dba92e', 8, y, 5, 1); L('#3f8f3a', 3, 8, 8, 15, 3); L('#6cbf4b', 13, 9, 9, 14, 3); R('#3f8f3a', 7, 14, 5, 2); }),
    potato: sprite(18, 18, ({ R, D }) => { D('#96652f', 9, 9.5, 6.8, 5.4); D('#c08a4a', 8.4, 8.8, 5.8, 4.4); D('#dcae70', 6.5, 7, 2.2, 1.4); R('#7a4f22', 10, 7); R('#7a4f22', 7, 11); R('#7a4f22', 12, 10); }),
    sunflower: sprite(18, 18, ({ R, D }) => { D('#e79a1f', 9, 9, 7.4); D('#fbcf3a', 9, 9, 6); for (let a = 0; a < 8; a++) R('#e79a1f', Math.round(8.5 + Math.cos(a * 0.785) * 5), Math.round(8.5 + Math.sin(a * 0.785) * 5)); D('#5d3620', 9, 9, 3.4); D('#7d4c2a', 8.5, 8.5, 1.6); }),
    melon: sprite(18, 18, ({ R, D }) => { D('#c97f28', 9, 10, 7, 6); D('#f2b84e', 8.6, 9.6, 6.2, 5.2); for (const x of [5, 9, 12]) R('#d18f33', x, 6, 1, 8); D('#ffe09a', 6.5, 7.5, 1.5, 1); R('#3f8f3a', 8, 2, 2, 3); R('#6cbf4b', 10, 2, 3, 1); }),
    apple: round('#d93a35', '#ff9a86', '#9c2230', leafStem),
    orange: round('#f39a2b', '#ffd28a', '#c96f17', (R) => { R('#4fa845', 8, 2, 4, 2); R('#2c6b30', 8, 3, 1, 2); }),
    pomegranate: round('#b8245a', '#ee7c9c', '#7d1440', (R) => { R('#b8245a', 7, 1, 1, 3); R('#b8245a', 9, 1, 1, 3); R('#b8245a', 11, 2, 1, 2); R('#7d1440', 7, 3, 5, 1); }),
    egg: egg('#fbf3e4', '#dcc8ab', '#ffffff'),
    duckegg: egg('#cfe3d2', '#9dbba6', '#f2fbf2'),
    milk: bottle('#fbfbf4', '#d8dbe0', '#4a90d0', (R) => R('#4a90d0', 5, 11, 8, 2)),
    goatmilk: bottle('#f7efd8', '#d9cba6', '#c98f2d', (R) => R('#a8632c', 5, 11, 8, 2)),
    coffee: sprite(18, 18, ({ R, P }) => { R('#f4ead8', 3, 7, 10, 9); R('#d1bfa2', 10, 8, 3, 8); R('#4a2a1a', 4, 7, 8, 2); R('#f4ead8', 13, 9, 3, 1); R('#f4ead8', 15, 10, 1, 3); R('#f4ead8', 13, 13, 3, 1); P('#ffffff', 5, 4, 6, 3, 5, 2, 9, 4, 10, 3, 9, 2); }),
    honey: bottle('#f0a92e', '#c97f1c', '#7a4a24', (R) => { R('#fff0b8', 5, 10, 8, 3); R('#f0a92e', 8, 11, 2, 1); }),
    mayo: bottle('#fff7dc', '#e0d3a6', '#3aa7b8', (R) => { R('#3aa7b8', 5, 11, 8, 3); R('#fff7dc', 7, 12, 4, 1); }),
    coin: sprite(18, 18, ({ R, D }) => { D('#b9781a', 9, 9, 7); D('#f6c83e', 8.6, 8.6, 6); D('#e0a52a', 8.8, 8.8, 4); R('#fff0a0', 8, 5, 2, 7); R('#fff0a0', 5, 5, 2, 1); }),
    bag: sprite(18, 18, ({ R }) => { R('#7a2436', 6, 1, 6, 2); R('#b03a4c', 3, 4, 12, 12); R('#7a2436', 12, 4, 3, 12); R('#d45a68', 4, 5, 8, 3); R('#8f2c3f', 4, 10, 10, 5); R('#f0c24a', 8, 9, 2, 3); }),
    star: sprite(18, 18, ({ R }) => { R('#58b7e8', 8, 1, 2, 14); R('#58b7e8', 2, 6, 14, 3); R('#58b7e8', 4, 9, 10, 3); R('#58b7e8', 4, 12, 3, 3); R('#58b7e8', 11, 12, 3, 3); R('#58b7e8', 6, 4, 6, 8); R('#c8efff', 7, 4, 2, 4); }),
    talk: sprite(18, 18, ({ R }) => { R('#fbf6e6', 2, 3, 14, 9); R('#fbf6e6', 4, 12, 3, 2); R('#fbf6e6', 4, 14, 1, 1); for (const x of [5, 8, 11]) R('#5d4a3a', x, 7, 2, 2); }),
    sell: sprite(18, 18, ({ R }) => { R('#8a5a30', 2, 6, 14, 10); R('#b57c44', 2, 6, 14, 4); R('#5d3a22', 2, 10, 14, 1); R('#f0c24a', 8, 9, 2, 3); R('#f6c83e', 5, 3, 3, 3); R('#f6c83e', 10, 2, 3, 4); }),
    hand: sprite(18, 18, ({ R }) => { for (const [x, y] of [[4, 4], [7, 2], [10, 3], [13, 5]]) R('#f0cba0', x, y, 2, 8); R('#f0cba0', 4, 9, 11, 5); R('#f0cba0', 2, 9, 2, 3); R('#cf9f70', 5, 13, 9, 2); }),
    lock: sprite(18, 18, ({ R }) => { R('#b9c0c8', 5, 2, 8, 2); R('#b9c0c8', 5, 2, 2, 7); R('#b9c0c8', 11, 2, 2, 7); R('#e0a52a', 3, 8, 12, 8); R('#b9781a', 3, 14, 12, 2); R('#4a2a1a', 8, 10, 2, 4); }),
    hoe0: hoe('#8a8f96', '#646a72', '#c5ccd3'),
    hoe1: hoe('#c9744a', '#96502f', '#f0ab82'),
    hoe2: hoe('#c9d4de', '#8fa0b0', '#ffffff'),
    hoe3: hoe('#f2b93a', '#c08420', '#fff0a0'),
    hoe4: hoe('#8d5fd0', '#5f3a9c', '#d0b0ff'),
  };
}

// ---------- props ----------

function props() {
  return {
    sign: sprite(20, 24, ({ R }) => { R('#6b4226', 9, 12, 3, 11); R('#a8703c', 1, 3, 18, 10); R('#c98f52', 1, 3, 18, 2); R('#6b4226', 4, 7, 12, 1); R('#6b4226', 4, 10, 8, 1); }),
    chest: sprite(30, 24, ({ R }) => { R('#8a5a30', 2, 6, 26, 16); R('#b57c44', 2, 6, 26, 7); R('#d19a5c', 2, 6, 26, 2); R('#5d3a22', 2, 13, 26, 1); R('#5d3a22', 7, 6, 2, 16); R('#5d3a22', 21, 6, 2, 16); R('#f0c24a', 13, 11, 4, 5); R('#6b4226', 14, 13, 2, 2); }),
    shrine: sprite(44, 54, ({ R, D }) => {
      R('#4b4d5c', 4, 46, 36, 6); R('#6a6d80', 4, 46, 36, 2); R('#3a3c49', 10, 12, 24, 34); R('#565969', 10, 12, 17, 34); R('#6a6d80', 12, 8, 18, 5); R('#565969', 16, 4, 10, 5);
      D('#f1ead8', 20, 24, 6.5, 4.2); D('#8d5fd0', 20, 24, 3.2); D(INK, 20, 24, 1.4); R('#d0b0ff', 18, 22);
      R('#8d5fd0', 15, 33, 8, 1); R('#8d5fd0', 13, 37, 4, 1); R('#8d5fd0', 20, 37, 5, 1); R('#f0a92e', 5, 41, 2, 5); R('#fff0a0', 5, 39, 2, 3); R('#f0a92e', 37, 41, 2, 5); R('#fff0a0', 37, 39, 2, 3);
    }),
    gateWood: sprite(32, 14, ({ R, L }) => { R('#a8703c', 1, 3, 30, 3); R('#a8703c', 1, 9, 30, 3); L('#8a5a30', 3, 10, 27, 4, 2); R('#6b4226', 1, 1, 3, 12); R('#6b4226', 28, 1, 3, 12); }),
  };
}

export function buildSprites() {
  return {
    chars: Object.fromEntries(Object.entries(LOOKS).map(([id, k]) => [id, characterSet(k)])),
    crops: crops(),
    trees: {
      apple: tree('#26693a', '#3a8f45', '#6cbf4b', 7),
      orange: tree('#1f6a4a', '#2f9160', '#62c27e', 21),
      pomegranate: tree('#4a6a2a', '#6a8f38', '#a3bf58', 33),
      forest: tree('#1f5638', '#2d7546', '#4d9a56', 91),
      forest2: tree('#2d5a2c', '#427a38', '#6f9f4a', 55),
    },
    animals: animals(),
    icons: icons(),
    props: props(),
  };
}
