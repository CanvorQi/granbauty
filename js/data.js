// Static game data. World positions use the original game's units (y points up);
// X() and Y() convert them to art pixels (y points down).
export const VERSION = '1.0.0';
export const UNIT = 8;
export const WORLD_W = 2312;
export const WORLD_H = 976;
export const X = (x) => (x + 140) * UNIT;
export const Y = (y) => (80 - y) * UNIT;

// size: bag space, grow: regrow time range in seconds
export const PRODUCTS = {
  wheat: { name: 'Buğday', price: 2, size: 1, xp: 1, grow: [20, 40], kind: 'crop' },
  corn: { name: 'Mısır', price: 6, size: 2, xp: 2, grow: [30, 60], kind: 'crop' },
  potato: { name: 'Patates', price: 12, size: 3, xp: 4, grow: [20, 80], kind: 'crop' },
  sunflower: { name: 'Ayçiçeği', price: 16, size: 4, xp: 8, grow: [40, 120], kind: 'crop' },
  melon: { name: 'Kavun', price: 36, size: 8, xp: 16, grow: [80, 160], kind: 'crop' },
  apple: { name: 'Elma', price: 10, size: 10, xp: 20, grow: [90, 140], kind: 'fruit' },
  orange: { name: 'Portakal', price: 30, size: 20, xp: 20, grow: [90, 140], kind: 'fruit' },
  pomegranate: { name: 'Nar', price: 200, size: 25, xp: 40, grow: [100, 140], kind: 'fruit' },
  egg: { name: 'Tavuk yumurtası', price: 24, size: 5, xp: 40, grow: [60, 80], kind: 'animal' },
  duckegg: { name: 'Ördek yumurtası', price: 30, size: 10, xp: 80, grow: [90, 140], kind: 'animal' },
  milk: { name: 'İnek sütü', price: 45, size: 20, xp: 140, grow: [100, 160], kind: 'animal' },
  goatmilk: { name: 'Keçi sütü', price: 55, size: 25, xp: 200, grow: [120, 180], kind: 'animal' },
};

export const FIELDS = [
  { crop: 'wheat', x0: -72.4, x1: -33.3 },
  { crop: 'corn', x0: -30.3, x1: 8.9, gate: -20.5 },
  { crop: 'potato', x0: 11.3, x1: 50.4, gate: 21.1 },
  { crop: 'sunflower', x0: 53, x1: 92.1, gate: 62.9 },
  { crop: 'melon', x0: 100.5, x1: 139.6, gate: 110.3 },
];

export const ORCHARDS = [
  { fruit: 'apple', level: 5, x0: -11, step: 8, cols: 14, rows: [-9, -17], gate: { x: -19.4, y: -1.8 } },
  { fruit: 'orange', level: 10, x0: -24.5, step: 7.2, cols: 17, rows: [-28.5, -37], gate: { x: -19.4, y: -20.9 } },
  { fruit: 'pomegranate', level: 20, x0: 101.5, step: 6.7, cols: 5, rows: [-9.5, -17.5], gate: { x: 109.7, y: -1.8 } },
];

export const MAX_ANIMALS = 12;
export const ANIMALS = {
  chicken: { name: 'Tavuk', product: 'egg', cost: 2000, x0: -89.2, x1: -55.2, door: -72.9, yard: [-85.3, -63.3], gate: -74.4 },
  duck: { name: 'Ördek', product: 'duckegg', cost: 4000, x0: -37.1, x1: -3.1, door: -20.8, yard: [-33.1, -11.2], gate: -22.2 },
  cow: { name: 'İnek', product: 'milk', cost: 6000, x0: 8, x1: 58.6, door: 24.3, yard: [11.9, 33.9], gate: 22.7 },
  goat: { name: 'Keçi', product: 'goatmilk', cost: 8000, x0: 65.8, x1: 116.4, door: 82.2, yard: [69.8, 91.7], gate: 80.4 },
};

export const LANDS = {
  corn: { name: 'Mısır tarlası', cost: 1000, icon: 'corn' },
  potato: { name: 'Patates tarlası', cost: 5000, icon: 'potato' },
  sunflower: { name: 'Ayçiçeği tarlası', cost: 20000, icon: 'sunflower' },
  melon: { name: 'Kavun tarlası', cost: 100000, icon: 'melon' },
  chicken: { name: 'Tavuk kümesi', cost: 20000, icon: 'egg' },
  duck: { name: 'Ördek kümesi', cost: 50000, icon: 'duckegg' },
  cow: { name: 'İnek ahırı', cost: 100000, icon: 'milk' },
  goat: { name: 'Keçi ahırı', cost: 300000, icon: 'goatmilk' },
};

export const UPGRADES = {
  bag: { name: 'Çanta Derinliği', desc: (l) => `Kapasite ${l * 10} → ${l * 10 + 10}`, cost: (l) => 20 * l * l },
  crop: { name: 'Değerli Mahsul', desc: () => 'Ekin ve meyve fiyatı +%50', cost: (l) => Math.round(30 * 1.45 ** (l - 1)) * 10 },
  care: { name: 'Dikkatli Toplama', desc: () => 'Tüm satışlar +%20', cost: (l) => Math.round(60 * 1.5 ** (l - 1)) * 10 },
  craft: { name: 'Değerli Zanaat', desc: () => 'Hayvan ürünü fiyatı +%50', cost: (l) => Math.round(30 * 1.45 ** (l - 1)) * 10 },
};

export const ITEMS = {
  coffee: { name: 'Kahve', desc: 'Hız verir', cost: 100, time: 20, key: 'Z' },
  honey: { name: 'Bal', desc: 'Kazandığın tecrübeyi 3’e katlar', cost: 200, time: 30, key: 'X' },
  mayo: { name: 'Mayonez', desc: 'Hayvanlardan iki kat ürün alırsın', cost: 400, time: 100, key: 'C' },
};

export const GUARDIAN_COST = 10000;
export const SPEED = 10; // units per second
export const COFFEE_BONUS = 4;

// Hoe tiers: minimum level and seconds between harvests while holding the action
export const HOES = [
  { level: 1, name: 'Eski Çapa', delay: 0.28 },
  { level: 3, name: 'Bakır Çapa', delay: 0.24 },
  { level: 6, name: 'Çelik Çapa', delay: 0.2 },
  { level: 12, name: 'Altın Çapa', delay: 0.16 },
  { level: 20, name: 'Mor Çapa', delay: 0.12 },
];

export const NPCS = {
  farmer: {
    name: 'Çiftçi', x: -77.6, y: 21.5,
    lines: ['Bırak oyalanmayı da işe başla.', 'Hızlı olsan iyi edersin.', 'Konuşmak gibi bir niyetim yok!', 'Çabuk ol!!!!!', 'Offfffff!'],
  },
  garden: {
    name: 'Bahçe Sahibi', x: -15.6, y: 1.2,
    lines: ['Elmaları toplarken dalları koparma.', 'Bu çiftliğin gelişmesi lazım.', 'Bir bahçe sahibi olmak istiyorsan bir tavsiye: sakın ayrılma!', 'Elmalar belirli süreyle çıkar, onları topladıktan sonra başka işlerle uğraş.', 'Hmm.......'],
  },
  keeper: {
    name: 'Çiftlik Bekçisi', x: -70.6, y: 32,
    lines: ['Hayvanları kaçırmalarına izin vermeyeceğim.', 'Burası gelecekte güzelleşecek.', 'Fagbalife Düzlükleri’ne git.', 'Hayvandan ürünü topladıktan sonra bekle.', '*nefes alır*...'],
  },
  guardian: {
    name: 'Gardiyan', x: 97.4, y: 1.1,
    lines: ['Hiç şansın yok!', 'Geri dur.', 'Uğraşma, çünkü geçemezsin.', 'Paranı öde de çıkayım.', 'Ighhhhh...'],
  },
};
