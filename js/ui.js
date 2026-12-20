// DOM overlay: title screen, HUD, shop panels, dialogs and toasts.
import { PRODUCTS, UPGRADES, LANDS, ANIMALS, ITEMS, HOES, MAX_ANIMALS, GUARDIAN_COST, VERSION } from './data.js';
import * as state from './state.js';
import { play, applySettings } from './audio.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('tr-TR');
let icons = {};
let game;
let panel = null; // {id, arg}

/** el('div.cls', {onclick}, ...children) */
function el(spec, props = {}, ...children) {
  const [tag, ...cls] = spec.split('.');
  const n = document.createElement(tag);
  n.className = cls.join(' ');
  Object.assign(n, props);
  n.append(...children.filter((c) => c !== null && c !== undefined));
  return n;
}
const icon = (id, cls = 'icon') => el(`img.${cls}`, { src: icons[id], alt: '', draggable: false });
const button = (label, onclick, cls = '', disabled = false) =>
  el(`button.btn${cls && `.${cls}`}`, { type: 'button', disabled, onclick: () => { play('click'); onclick(); } }, ...[label].flat());
const price = (n) => [icon('coin', 'mini'), fmt(n)];

export const isOpen = () => panel !== null;

export function closePanel() {
  panel = null;
  $('modal').hidden = true;
  $('panel').replaceChildren();
  document.activeElement?.blur();
}

export function openPanel(id, arg) {
  panel = { id, arg };
  render();
  $('modal').hidden = false;
  $('panel').scrollTop = 0;
  // Shops focus the panel itself so a held action key cannot buy something by accident.
  const dialog = ['talk', 'help', 'about'].includes(id) && $('panel').querySelector('.btn');
  (dialog || $('panel')).focus({ preventScroll: true });
}

function render() {
  const scroll = $('panel').scrollTop;
  const focused = [...$('panel').querySelectorAll('button')].indexOf(document.activeElement);
  $('panel').replaceChildren(...PANELS[panel.id](panel.arg));
  $('panel').scrollTop = scroll;
  if (focused >= 0) $('panel').querySelectorAll('button')[focused]?.focus({ preventScroll: true });
}

function buy(ok) {
  if (!ok) { play('deny'); return; }
  play('wood');
  state.save();
  render();
  updateHud();
}

const header = (title, closable = true) => el('header', {}, el('h2', {}, title),
  closable ? el('button.close', { type: 'button', ariaLabel: 'Kapat', onclick: () => { play('click'); closePanel(); } }, '✕') : null);
const purse = () => el('p.purse', {}, ...price(state.S.coin));
const row = (ic, title, note, action) => el('div.row', {}, icon(ic), el('div.info', {}, el('b', {}, title), el('span', {}, note)), action);
const priceButton = (cost, fn) => button(price(cost), () => buy(fn()), 'buy', state.S.coin < cost);
const tag = (text) => el('span.tag', {}, text);

const UPGRADE_ICONS = { bag: 'bag', crop: 'wheat', care: 'hand', craft: 'milk' };

const PANELS = {
  market: () => [header('Market'), purse(), ...Object.entries(UPGRADES).map(([id, u]) => {
    const l = state.S.up[id];
    return row(UPGRADE_ICONS[id], `${u.name} · seviye ${l}`, u.desc(l), priceButton(u.cost(l), () => state.buyUpgrade(id)));
  })],
  estate: () => [header('Emlakçı'), purse(), ...Object.entries(LANDS).map(([id, l]) =>
    row(l.icon, l.name, PRODUCTS[id] ? `Tanesi ${PRODUCTS[id].price} altın` : `${ANIMALS[id].name} beslemek için`,
      state.S.lands[id] ? tag('Senin') : priceButton(l.cost, () => state.buyLand(id))))],
  animals: () => [header('Hayvan Satıcısı'), purse(), ...Object.entries(ANIMALS).map(([id, a]) => {
    const n = state.S.animals[id];
    const action = !state.S.lands[id] ? tag('Önce yerini al') : n >= MAX_ANIMALS ? tag('MAX') : priceButton(a.cost, () => state.buyAnimal(id));
    return row(a.product, `${a.name} · x${n}`, `${PRODUCTS[a.product].name}: ${PRODUCTS[a.product].price} altın`, action);
  })],
  wizard: () => [header('Büyücünün Yeri'), purse(), ...Object.entries(ITEMS).map(([id, i]) =>
    row(id, `${i.name} · x${state.S.items[id]}`, `${i.desc} (${i.time} sn)`, priceButton(i.cost, () => state.buyItem(id))))],
  shrine: () => [header('Tapınak seni izliyor'), el('ul.stats', {}, ...Object.entries(PRODUCTS).map(([id, p]) =>
    el('li', {}, icon(id, 'mini'), el('span', {}, p.name), el('b', {}, fmt(state.S.stats[id]))))),
  el('p.note', {}, `Marketten ${fmt(state.S.stats.market)} geliştirme, emlakçıdan ${fmt(state.S.stats.land)} arazi, büyücüden ${fmt(state.S.stats.wizard)} eşya aldın.`)],
  talk: ({ name, text }) => [header(name), el('p.speech', {}, text), button('Tamam', closePanel)],
  guardian: ({ text }) => [header('Gardiyan'), el('p.speech', {}, text), purse(),
    button(['Parayı ver: ', ...price(GUARDIAN_COST)], () => {
      if (!state.payGuardian(GUARDIAN_COST)) { play('deny'); return; }
      play('coin');
      state.save();
      closePanel();
      toast('Gardiyan yoldan çekildi!');
    }, 'buy', state.S.coin < GUARDIAN_COST),
    button('Vazgeç', closePanel)],
  confirm: ({ title, text, yes, action }) => [header(title), el('p.speech', {}, text), button(yes, action, 'danger'), button('Vazgeç', closePanel)],
  pause: () => [header('Mola'), button('Oyuna dön', closePanel), ...options(),
    button('Kaydı dosyaya aktar', exportFile), button('Ana menüye dön', () => { closePanel(); game.toMenu(); })],
  settings: () => [header('Ayarlar'), ...options(), button('Kaydı dosyadan yükle', () => $('file').click()),
    state.hasSave() ? button('Kaydı dosyaya aktar', () => { state.load(); exportFile(); }) : null].filter(Boolean),
  about: () => [header('Hakkında'), el('p.speech', {}, 'Yapımcı: Tarık Hurma\n\nGranbauTy 0.1.3’ün tarayıcı için yeniden yapımı. Bütün grafikler ve sesler bu sürüm için sıfırdan, kodla üretildi.\n\nİyi eğlenceler...'),
    el('p.note', {}, `Sürüm ${VERSION}`)],
  help: () => [header('Nasıl oynanır?'), el('p.speech', {}, document.body.classList.contains('touch')
    ? 'Ekranın herhangi bir yerine basılı tutup sürükleyerek yürü. Sağdaki büyük düğme topla, konuş, sat gibi işleri yapar; ekinlerde basılı tutabilirsin.'
    : 'WASD ya da ok tuşlarıyla yürü. Boşluk, E ya da fare tıklaması topla, konuş, sat gibi işleri yapar; ekinlerde basılı tutabilirsin. Z, X, C: eşyalar. Esc: mola.'),
  el('p.speech', {}, 'Çantanı doldur, marketteki sandığa sat, kazancınla çiftliğini büyüt.'), button('Haydi başlayalım', closePanel)],
};

const toggle = (key, label) => button(`${label}: ${state.settings[key] ? 'Açık' : 'Kapalı'}`, () => {
  state.settings[key] = !state.settings[key];
  state.saveSettings();
  applySettings();
  render();
});
const options = () => [toggle('music', 'Müzik'), toggle('sfx', 'Sesler')];

function exportFile() {
  const url = URL.createObjectURL(new Blob([state.exportSave()], { type: 'application/json' }));
  el('a', { href: url, download: 'granbauty-kayit.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toast(text, ic) {
  const n = el('div.toast', {}, ic ? icon(ic, 'mini') : null, text);
  $('toasts').append(n);
  while ($('toasts').childElementCount > 3) $('toasts').firstElementChild.remove();
  setTimeout(() => n.remove(), 2600);
}

// ---------- HUD ----------

const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const setSrc = (node, id) => { if (node.dataset.icon !== id) { node.dataset.icon = id; node.src = icons[id]; } };

// The next sensible step, so new players always know what to do.
function goal() {
  const { S } = state;
  if (S.used > 0 && S.used >= state.bagMax() * 0.8) return 'Çantan doldu: marketteki sandığa sat';
  if (S.stats.wheat === 0) return 'Buğday tarlasına gir ve buğday topla';
  if (S.up.bag === 1) return 'Marketten çantanı büyüt';
  const land = Object.entries(LANDS).filter(([id]) => !S.lands[id]).sort((a, b) => a[1].cost - b[1].cost)[0];
  if (!S.guardian && S.lands.corn && S.lands.potato) return `Gardiyana ${fmt(GUARDIAN_COST)} altın ver`;
  if (land) return `${land[1].name} için ${fmt(land[1].cost)} altın biriktir`;
  return 'Bütün topraklar senin. Çiftliğinin tadını çıkar!';
}

export function updateHud() {
  const { S } = state;
  const max = state.bagMax();
  setText($('coin'), fmt(S.coin));
  setText($('level'), `Seviye ${S.level}`);
  setText($('xp'), `${fmt(S.xp)} / ${fmt(state.xpMax())} TP`);
  $('xpbar').style.width = `${(100 * S.xp) / state.xpMax()}%`;
  setText($('bagtext'), `${S.used} / ${max}`);
  $('bagbar').style.width = `${Math.min(100, (100 * S.used) / max)}%`;
  $('bag').classList.toggle('full', S.used >= max);
  setSrc($('hoe'), `hoe${state.hoeTier()}`);
  $('hoe').title = HOES[state.hoeTier()].name;
  setText($('goal'), goal());
  for (const id in ITEMS) {
    const b = $(`item-${id}`);
    const left = state.buffLeft(id);
    b.hidden = !S.items[id] && !left;
    b.classList.toggle('active', left > 0);
    setText(b.querySelector('.count'), `x${S.items[id]}`);
    setText(b.querySelector('.left'), left > 0 ? `${Math.ceil(left)} sn` : '');
  }
}

export function setAction(target) {
  const b = $('action');
  b.classList.toggle('idle', !target);
  setSrc($('actionicon'), target?.icon ?? 'hand');
  setText($('actionlabel'), target?.label ?? '');
}

export function showMenu(on) {
  $('menu').hidden = !on;
  $('hud').hidden = on;
  $('continue').disabled = !state.hasSave();
}

export function initUi(spriteIcons, handlers) {
  icons = Object.fromEntries(Object.entries(spriteIcons).map(([id, c]) => [id, c.toDataURL()]));
  game = handlers;
  for (const n of document.querySelectorAll('img[data-src]')) n.src = icons[n.dataset.src];

  const on = (id, fn) => $(id).addEventListener('click', () => { play('click'); fn(); });
  on('new', () => (state.hasSave()
    ? openPanel('confirm', { title: 'Yeni oyun', text: 'Eski kaydın silinecek. Emin misin?', yes: 'Baştan başla', action: () => { closePanel(); game.start(true); } })
    : game.start(true)));
  on('continue', () => game.start(false));
  on('settings', () => openPanel('settings'));
  on('about', () => openPanel('about'));
  on('pause', () => openPanel('pause'));
  for (const [id, i] of Object.entries(ITEMS)) {
    const b = el('button.item', { type: 'button', id: `item-${id}`, title: `${i.name}: ${i.desc}`, hidden: true, onclick: () => { game.useItem(id); b.blur(); } },
      icon(id), el('span.count'), el('span.key', {}, i.key), el('span.left'));
    $('items').append(b);
  }
  $('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) closePanel(); });
  $('file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const ok = state.importSave(await file.text());
    play(ok ? 'coin' : 'deny');
    toast(ok ? 'Kayıt yüklendi, “Devam” ile oynayabilirsin.' : 'Bu dosya geçerli bir GranbauTy kaydı değil.');
    closePanel();
    showMenu(true);
  });
}
