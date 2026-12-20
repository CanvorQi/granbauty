import { PRODUCTS, LANDS, ANIMALS, UPGRADES, ITEMS, HOES, MAX_ANIMALS } from './data.js';

const SAVE_KEY = 'granbauty.save';
const SETTINGS_KEY = 'granbauty.settings';

const zeros = (obj, value = 0) => Object.fromEntries(Object.keys(obj).map((k) => [k, value]));

function fresh() {
  return {
    v: 1,
    time: 0,
    coin: 0,
    level: 1,
    xp: 0,
    guardian: 0,
    used: 0,
    bag: zeros(PRODUCTS),
    up: zeros(UPGRADES, 1),
    items: zeros(ITEMS),
    buffs: zeros(ITEMS), // game time at which each buff ends
    lands: zeros(LANDS),
    animals: zeros(ANIMALS),
    stats: { ...zeros(PRODUCTS), market: 0, land: 0, wizard: 0 },
    pos: { x: -80, y: 17.5 },
    grow: {}, // key -> [start, end] in game time, only for things still growing
  };
}

// Live binding: importers always see the current state object.
export let S = fresh();

const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

// Saves can come from user files, so copy only known numeric fields.
function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const s = fresh();
  for (const [key, def] of Object.entries(s)) {
    if (key === 'grow') continue;
    if (typeof def === 'number') s[key] = Math.max(0, num(raw[key], def));
    else for (const k of Object.keys(def)) def[k] = num(raw[key]?.[k], def[k]);
  }
  s.level = Math.max(1, Math.floor(s.level));
  for (const k in s.up) s.up[k] = Math.max(1, Math.floor(s.up[k]));
  for (const k in s.animals) s.animals[k] = Math.min(MAX_ANIMALS, Math.max(0, Math.floor(s.animals[k])));
  for (const group of [s.bag, s.items, s.stats]) for (const k in group) group[k] = Math.max(0, Math.floor(group[k]));
  for (const [k, g] of Object.entries(raw.grow ?? {})) {
    if (Array.isArray(g) && num(g[0], null) !== null && num(g[1], null) !== null && g[1] > s.time) s.grow[k] = [g[0], g[1]];
  }
  return s;
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export const hasSave = () => sanitize(read(SAVE_KEY)) !== null;
export const save = () => write(SAVE_KEY, S);
export const newGame = () => { S = fresh(); };
export function load() {
  const s = sanitize(read(SAVE_KEY));
  if (s) S = s;
  return s !== null;
}
export const exportSave = () => JSON.stringify(S);
export function importSave(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return false; }
  const s = sanitize(raw);
  if (!s) return false;
  S = s;
  return save();
}

export const settings = { music: true, sfx: true, ...read(SETTINGS_KEY) };
export const saveSettings = () => write(SETTINGS_KEY, settings);

export const bagMax = () => S.up.bag * 10;
export const xpMax = () => S.level * 10;
export const buffLeft = (id) => Math.max(0, S.buffs[id] - S.time);
export const hoeTier = () => HOES.findLastIndex((h) => S.level >= h.level);

// 1 = ready, otherwise growth progress in [0, 1)
export function growth(key) {
  const g = S.grow[key];
  if (!g) return 1;
  if (S.time >= g[1]) { delete S.grow[key]; return 1; }
  return Math.max(0, (S.time - g[0]) / (g[1] - g[0]));
}

export function unitPrice(id) {
  const p = PRODUCTS[id];
  const own = p.kind === 'animal' ? S.up.craft : S.up.crop;
  return p.price * (1 + 0.5 * (own - 1)) * (1 + 0.2 * (S.up.care - 1));
}

export const bagValue = () => Math.round(Object.keys(S.bag).reduce((sum, id) => sum + S.bag[id] * unitPrice(id), 0));

/** Collects one product. Returns null when the bag has no room for it. */
export function collect(id, key) {
  const p = PRODUCTS[id];
  if (S.used + p.size > bagMax()) return null;
  const count = p.kind === 'animal' && buffLeft('mayo') > 0 ? 2 : 1;
  S.used += p.size;
  S.bag[id] += count;
  S.stats[id] += count;
  S.grow[key] = [S.time, S.time + p.grow[0] + Math.random() * (p.grow[1] - p.grow[0])];
  const xp = p.xp * (buffLeft('honey') > 0 ? 3 : 1);
  S.xp += xp;
  let levels = 0;
  while (S.xp >= xpMax()) { S.xp -= xpMax(); S.level++; levels++; }
  return { count, xp, levels };
}

export function sellAll() {
  const total = bagValue();
  S.coin += total;
  S.used = 0;
  for (const id in S.bag) S.bag[id] = 0;
  return total;
}

function pay(cost) {
  if (S.coin < cost) return false;
  S.coin -= cost;
  return true;
}

export function buyUpgrade(id) {
  if (!pay(UPGRADES[id].cost(S.up[id]))) return false;
  S.up[id]++;
  S.stats.market++;
  return true;
}
export function buyLand(id) {
  if (S.lands[id] || !pay(LANDS[id].cost)) return false;
  S.lands[id] = 1;
  S.stats.land++;
  return true;
}
export function buyAnimal(id) {
  if (!S.lands[id] || S.animals[id] >= MAX_ANIMALS || !pay(ANIMALS[id].cost)) return false;
  S.animals[id]++;
  return true;
}
export function buyItem(id) {
  if (!pay(ITEMS[id].cost)) return false;
  S.items[id]++;
  S.stats.wizard++;
  return true;
}
export function payGuardian(cost) {
  if (S.guardian || !pay(cost)) return false;
  S.guardian = 1;
  return true;
}
export function useItem(id) {
  if (S.items[id] < 1) return false;
  S.items[id]--;
  S.buffs[id] = Math.max(S.buffs[id], S.time) + ITEMS[id].time;
  return true;
}
