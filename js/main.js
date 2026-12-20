import { X, Y, UNIT, WORLD_W, WORLD_H, PRODUCTS, ANIMALS, NPCS, HOES, SPEED, COFFEE_BONUS } from './data.js';
import * as state from './state.js';
import { buildSprites, FRUIT_SPOTS } from './sprites.js';
import { walls, gates, roofs, plants, pens, points, water, renderGround } from './world.js';
import { initInput, movement, takePress, actionHeld, releaseAll } from './input.js';
import { initUi, updateHud, setAction, openPanel, closePanel, isOpen, showMenu, toast } from './ui.js';
import * as audio from './audio.js';

const view = document.getElementById('view');
const ctx = view.getContext('2d', { alpha: false });
const sprites = buildSprites();
const ground = renderGround(sprites);

const player = { x: 0, y: 0, dir: 'down', walk: 0, moving: false, pose: 0, poseTime: 0 };
const cam = { x: 0, y: 0, w: 0, h: 0, zoom: 3 };
const herd = {}; // animal type -> wandering actors
const popups = [];
let mode = 'menu';
let clock = 0; // visual clock, keeps running in menus
let harvestWait = 0;
let saveWait = 0;
let target = null;

for (const id in ANIMALS) {
  herd[id] = pens[id].spots.map((s, i) => ({ id, key: `${id}${i}`, x: s.x, y: s.y, tx: s.x, ty: s.y, wait: 1 + Math.random() * 8, face: i % 2 ? 'left' : 'right' }));
}

// ---------- setup ----------

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 3);
  view.width = Math.round(innerWidth * dpr);
  view.height = Math.round(innerHeight * dpr);
  cam.zoom = Math.max(2, Math.round(Math.sqrt(view.width * view.height) / 300));
  cam.w = view.width / cam.zoom;
  cam.h = view.height / cam.zoom;
}
addEventListener('resize', resize);
resize();

function start(fresh) {
  if (fresh) { state.newGame(); state.save(); } else if (!state.load()) return;
  const { pos } = state.S;
  player.x = X(pos.x);
  player.y = Y(pos.y);
  player.dir = 'down';
  if (blocked(player.x, player.y)) { player.x = X(-80); player.y = Y(17.5); }
  popups.length = 0;
  mode = 'play';
  releaseAll();
  showMenu(false);
  updateHud();
  if (fresh) openPanel('help');
}

function persist() {
  if (mode !== 'play') return;
  state.S.pos = { x: player.x / UNIT - 140, y: 80 - player.y / UNIT };
  state.save();
}

function toMenu() {
  persist();
  mode = 'menu';
  showMenu(true);
}

function useItem(id) {
  if (mode !== 'play' || isOpen() || !state.useItem(id)) return;
  audio.play('drink');
  pose(4, 0.7);
  updateHud();
}

function pose(frame, time) {
  player.pose = frame;
  player.poseTime = time;
}

// ---------- collision ----------

function gateClosed(gate) {
  if (gate.kind === 'land') return !state.S.lands[gate.id];
  if (gate.kind === 'level') return state.S.level < gate.level;
  return !state.S.guardian;
}

// The player collides with a small box around the feet.
function blocked(x, y) {
  const hit = (r) => x + 4 > r.x && x - 4 < r.x + r.w && y > r.y && y - 5 < r.y + r.h;
  return walls.some(hit) || gates.some((g) => hit(g.rect) && gateClosed(g));
}

function move(dx, dy) {
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2);
  for (let i = 0; i < steps; i++) {
    if (!blocked(player.x + dx / steps, player.y)) player.x += dx / steps;
    if (!blocked(player.x, player.y + dy / steps)) player.y += dy / steps;
  }
}

// ---------- interaction ----------

const dist = (o) => Math.hypot(o.x - player.x, o.y - player.y);

function findTarget() {
  const { S } = state;
  let best = null;
  let bestD = Infinity;
  const consider = (o, reach, make) => {
    const d = dist(o);
    if (d < reach && d < bestD) { bestD = d; best = make; }
  };
  for (const p of points) {
    if (p.kind === 'shop') consider(p, p.r, () => ({ label: p.label, icon: p.icon, at: { x: p.nx ?? p.x, y: (p.ny ?? p.y) - 30 }, act: () => openPanel(p.panel) }));
    else if (p.kind === 'sell') consider(p, p.r, () => ({ label: 'Sat', icon: 'sell', at: { x: p.nx, y: p.ny - 24 }, act: sell }));
    else if (gateClosed(p.gate)) consider(p, p.r, () => ({ label: 'Oku', icon: 'lock', at: { x: p.x, y: p.y - 26 }, act: () => openPanel('talk', { name: 'Tabela', text: p.text }) }));
  }
  for (const [id, n] of Object.entries(NPCS)) {
    if (id === 'guardian' && S.guardian) continue;
    const o = { x: X(n.x), y: Y(n.y) };
    consider(o, 26, () => ({ label: 'Konuş', icon: 'talk', at: { x: o.x, y: o.y - 30 }, act: () => openPanel(id === 'guardian' ? id : 'talk', { name: n.name, text: n.lines[Math.floor(Math.random() * n.lines.length)] }) }));
  }
  if (best) return best();

  for (const id in herd) {
    for (let i = 0; i < S.animals[id]; i++) {
      const a = herd[id][i];
      if (state.growth(a.key) === 1) consider(a, 24, () => ({ label: 'Topla', icon: ANIMALS[id].product, at: { x: a.x, y: a.y - 26 }, hold: true, act: () => gather(ANIMALS[id].product, a.key, a, id) }));
    }
  }
  for (const p of plants) {
    if (Math.abs(p.x - player.x) > 30 || Math.abs(p.y - player.y) > 30) continue;
    if (p.tree) {
      const spot = FRUIT_SPOTS.findIndex((_, i) => state.growth(`${p.key}.${i}`) === 1);
      if (spot >= 0) consider(p, 22, () => ({ label: 'Topla', icon: p.id, at: { x: p.x, y: p.y - 58 }, hold: true, act: () => gather(p.id, `${p.key}.${spot}`, p, 'leaf') }));
    } else if (state.growth(p.key) === 1) consider(p, 18, () => ({ label: 'Topla', icon: p.id, at: { x: p.x, y: p.y - 28 }, hold: true, act: () => gather(p.id, p.key, p, 'leaf') }));
  }
  return best?.() ?? null;
}

function gather(id, key, at, sound) {
  const got = state.collect(id, key);
  if (!got) {
    if (harvestWait <= 0) { audio.play('deny'); toast('Çantada yeterli yer yok', 'bag'); }
    harvestWait = 1.2;
    return;
  }
  harvestWait = HOES[state.hoeTier()].delay;
  audio.play(sound);
  pose(3, 0.2);
  if (Math.abs(at.x - player.x) > 3) player.dir = at.x > player.x ? 'right' : 'left';
  popups.push({ x: at.x, y: at.y - 18, t: 0, icon: id, text: `+${got.count}` });
  if (got.levels) {
    audio.play('level');
    toast(`Seviye ${state.S.level} oldun!`, 'star');
    for (const g of gates) if (g.kind === 'level' && state.S.level >= g.level && state.S.level - got.levels < g.level) toast(`${PRODUCTS[g.id].name} bahçesi açıldı!`, g.id);
  }
  updateHud();
}

function sell() {
  if (!state.S.used) { audio.play('deny'); toast('Çantan boş', 'bag'); return; }
  const total = state.sellAll();
  audio.play('coin');
  popups.push({ x: player.x, y: player.y - 30, t: 0, icon: 'coin', text: `+${total.toLocaleString('tr-TR')}` });
  persist();
  updateHud();
}

// ---------- update ----------

function update(dt) {
  clock += dt;
  for (const id in herd) for (let i = 0; i < state.S.animals[id]; i++) wander(herd[id][i], pens[id].box, dt);
  for (let i = popups.length - 1; i >= 0; i--) if ((popups[i].t += dt) > 1) popups.splice(i, 1);

  if (mode === 'menu') {
    cam.x = (WORLD_W - cam.w) * (0.5 - 0.45 * Math.cos(clock * 0.03));
    cam.y = clampCam(Y(17) - cam.h / 2, WORLD_H, cam.h);
    return;
  }

  harvestWait -= dt;
  player.poseTime -= dt;
  const busy = isOpen();
  if (!busy) {
    state.S.time += dt;
    const v = movement();
    const speed = (SPEED + (state.buffLeft('coffee') > 0 ? COFFEE_BONUS : 0)) * UNIT;
    player.moving = Math.hypot(v.x, v.y) > 0.01;
    if (player.moving) {
      player.walk += dt * 9 * Math.hypot(v.x, v.y);
      player.dir = Math.abs(v.x) >= Math.abs(v.y) ? (v.x > 0 ? 'right' : 'left') : v.y > 0 ? 'down' : 'up';
      move(v.x * speed * dt, v.y * speed * dt);
    }
    target = findTarget();
    const pressed = takePress();
    // The harvest delay must never swallow a press meant for selling, talking or shopping.
    if (target && (target.hold ? harvestWait <= 0 && (pressed || actionHeld()) : pressed)) {
      target.act();
      if (isOpen()) releaseAll();
    }
    if ((saveWait += dt) > 10) { saveWait = 0; persist(); }
  } else {
    player.moving = false;
    target = null;
  }
  setAction(target);
  if (Math.floor(clock * 5) !== Math.floor((clock - dt) * 5)) updateHud();

  for (const roof of roofs) {
    const r = roof.rect;
    const inside = player.x > r.x && player.x < r.x + r.w && player.y > r.y - 4 && player.y < r.y + r.h + 24;
    roof.alpha += ((inside ? 0 : 1) - roof.alpha) * Math.min(1, dt * 8);
  }
  cam.x = clampCam(player.x - cam.w / 2, WORLD_W, cam.w);
  cam.y = clampCam(player.y - 12 - cam.h / 2, WORLD_H, cam.h);
}

const clampCam = (v, world, size) => (size >= world ? (world - size) / 2 : Math.max(0, Math.min(world - size, v)));

function wander(a, box, dt) {
  const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
  if (d > 1) {
    const s = Math.min(d, 9 * dt);
    a.x += (dx / d) * s;
    a.y += (dy / d) * s;
    if (Math.abs(dx) > 1) a.face = dx > 0 ? 'right' : 'left';
    a.moving = true;
    return;
  }
  a.moving = false;
  if ((a.wait -= dt) > 0) return;
  a.wait = 4 + Math.random() * 10;
  a.tx = Math.max(box.x, Math.min(box.x + box.w, a.x + (Math.random() - 0.5) * 60));
  a.ty = Math.max(box.y, Math.min(box.y + box.h, a.y + (Math.random() - 0.5) * 40));
}

// ---------- drawing ----------

const visible = (x, y, m = 64) => x > cam.x - m && x < cam.x + cam.w + m && y > cam.y - m && y < cam.y + cam.h + m;
const shadow = (x, y, w) => { ctx.fillStyle = 'rgba(30,20,30,.22)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - 2), w, 3); };
const stand = (img, x, y) => ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height + 1));

function drawPlant(p) {
  if (p.tree) {
    shadow(p.x, p.y, 26);
    const behind = mode === 'play' && Math.abs(player.x - p.x) < 24 && player.y < p.y && player.y > p.y - 56;
    if (behind) ctx.globalAlpha = 0.55;
    stand(sprites.trees[p.id], p.x, p.y + 2);
    FRUIT_SPOTS.forEach(([fx, fy], i) => {
      if (state.growth(`${p.key}.${i}`) === 1) ctx.drawImage(sprites.icons[p.id], Math.round(p.x - 23 + fx - 5), Math.round(p.y - 57 + fy - 5), 11, 11);
    });
    ctx.globalAlpha = 1;
    return;
  }
  const g = state.growth(p.key);
  const img = sprites.crops[p.id][g === 1 ? 2 : g > 0.5 ? 1 : 0];
  const sway = g === 1 && Math.sin(clock * 1.6 + p.x * 0.05) > 0.75 ? 1 : 0;
  ctx.drawImage(img, Math.round(p.x - img.width / 2) + sway, Math.round(p.y - img.height + 2));
}

function drawAnimal(a) {
  const frames = sprites.animals[a.id][a.face];
  shadow(a.x, a.y, frames[0].width - 10);
  stand(frames[a.moving && Math.floor(clock * 6) % 2 ? 1 : 0], a.x, a.y);
  if (state.growth(a.key) === 1) {
    const bob = Math.round(Math.sin(clock * 3 + a.x) * 1.5);
    ctx.drawImage(sprites.icons[ANIMALS[a.id].product], Math.round(a.x - 6), Math.round(a.y - frames[0].height - 12 + bob), 12, 12);
  }
}

function drawPerson(look, x, y, dir, frame) {
  shadow(x, y, 12);
  stand(sprites.chars[look][dir][frame], x, y);
}

function drawPlayer() {
  let frame = 0;
  if (player.poseTime > 0) frame = player.pose;
  else if (player.moving) frame = [1, 0, 2, 0][Math.floor(player.walk) % 4];
  drawPerson('player', player.x, player.y, player.dir, frame);
}

function draw() {
  const z = cam.zoom;
  const ox = Math.round(cam.x * z), oy = Math.round(cam.y * z);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#24502c';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.setTransform(z, 0, 0, z, -ox, -oy);

  // only the visible slice of the ground
  const sx = Math.max(0, Math.floor(cam.x)), sy = Math.max(0, Math.floor(cam.y));
  const sw = Math.min(WORLD_W - sx, Math.ceil(cam.w) + 2), sh = Math.min(WORLD_H - sy, Math.ceil(cam.h) + 2);
  ctx.drawImage(ground, sx, sy, sw, sh, sx, sy, sw, sh);

  const r = water[0];
  ctx.fillStyle = '#8fd0f0';
  for (let i = 0; i < r.h; i += 22) {
    const y = r.y + ((i + clock * 10) % r.h);
    if (visible(r.x, y) && (y < Y(6.2) || y > Y(2.2))) ctx.fillRect(Math.round(r.x + 3 + ((i * 7) % 8)), Math.round(y), 4, 1);
  }

  const list = [];
  const add = (x, y, fn) => { if (visible(x, y)) list.push({ y, fn }); };
  for (const p of plants) add(p.x, p.y, () => drawPlant(p));
  for (const id in herd) for (let i = 0; i < state.S.animals[id]; i++) { const a = herd[id][i]; add(a.x, a.y, () => drawAnimal(a)); }
  for (const g of gates) {
    if (g.kind === 'guardian' || !gateClosed(g)) continue;
    const img = sprites.props.gateWood;
    add(g.rect.x, g.rect.y + g.rect.h, () => ctx.drawImage(img, Math.round(g.rect.x - 1), Math.round(g.rect.y)));
  }
  for (const p of points) {
    if (p.kind === 'sign' && gateClosed(p.gate)) add(p.x, p.y, () => { stand(sprites.props.sign, p.x, p.y); ctx.drawImage(sprites.icons[p.icon], Math.round(p.x - 5), Math.round(p.y - 22), 11, 11); });
    if (p.kind === 'sell') add(p.nx, p.ny, () => stand(sprites.props.chest, p.nx, p.ny));
    if (p.npc) add(p.nx, p.ny, () => drawClipped(p));
    if (p.panel === 'shrine') add(p.x, p.y, () => stand(sprites.props.shrine, p.x, p.y - 2));
  }
  for (const [id, n] of Object.entries(NPCS)) {
    if (id === 'guardian' && state.S.guardian) continue;
    const x = X(n.x), y = Y(n.y);
    const near = mode === 'play' && Math.abs(player.x - x) < 60 && Math.abs(player.y - y) < 40;
    add(x, y, () => drawPerson(id, x, y, near && Math.abs(player.x - x) > 12 ? (player.x > x ? 'right' : 'left') : 'down', 0));
  }
  if (mode === 'play') add(player.x, player.y, drawPlayer);
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.fn();

  for (const roof of roofs) {
    if (roof.alpha < 0.02) continue;
    ctx.globalAlpha = mode === 'menu' ? 1 : roof.alpha;
    ctx.drawImage(roof.image, Math.round(roof.rect.x - 4), Math.round(roof.rect.y - 4));
  }
  ctx.globalAlpha = 1;

  if (target) {
    const x = Math.round(target.at.x), y = Math.round(target.at.y + Math.sin(clock * 5) * 1.5);
    ctx.fillStyle = '#2b1b1e'; ctx.fillRect(x - 4, y - 1, 9, 3); ctx.fillRect(x - 3, y + 1, 7, 2); ctx.fillRect(x - 2, y + 3, 5, 2); ctx.fillRect(x - 1, y + 5, 3, 1);
    ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - 3, y, 7, 1); ctx.fillRect(x - 2, y + 1, 5, 2); ctx.fillRect(x - 1, y + 3, 3, 1); ctx.fillRect(x, y + 4, 1, 1);
  }

  // popups use screen resolution so the text stays crisp
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `800 ${Math.round(z * 8)}px "Trebuchet MS", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = z * 2;
  ctx.lineJoin = 'round';
  for (const p of popups) {
    const x = Math.round(p.x * z - ox), y = Math.round((p.y - p.t * 16) * z - oy);
    ctx.globalAlpha = Math.min(1, (1 - p.t) * 2.5);
    ctx.drawImage(sprites.icons[p.icon], x - 12 * z, y - 6 * z, 12 * z, 12 * z);
    ctx.strokeStyle = '#2b1b1e';
    ctx.fillStyle = '#fff6d8';
    ctx.strokeText(p.text, x + z, y);
    ctx.fillText(p.text, x + z, y);
  }
  ctx.globalAlpha = 1;
}

// Shopkeepers stand behind a counter that hides their legs.
function drawClipped(p) {
  const img = sprites.chars[p.npc].down[0];
  const cut = p.npc === 'estate' ? 0 : 8;
  ctx.drawImage(img, 0, 0, img.width, img.height - cut, Math.round(p.nx - img.width / 2), Math.round(p.ny - img.height + cut), img.width, img.height - cut);
}

// ---------- boot ----------

initUi(sprites.icons, { start, toMenu, useItem });
initInput({
  canvas: view,
  action: document.getElementById('action'),
  joystick: document.getElementById('joystick'),
  active: () => mode === 'play' && !isOpen(),
  escape: () => { if (isOpen()) closePanel(); else if (mode === 'play') { releaseAll(); openPanel('pause'); } },
  item: useItem,
});
showMenu(true);

for (const type of ['pointerdown', 'keydown']) addEventListener(type, audio.unlock, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { persist(); releaseAll(); audio.suspend(); } else audio.resume();
});
addEventListener('pagehide', persist);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
