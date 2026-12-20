// Keyboard, mouse and touch, merged into one movement vector and one action button.
const keys = new Set();
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const held = { key: false, mouse: false, touch: false };
let pressed = false;

const MOVE = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const ACTION = new Set(['Space', 'KeyE', 'Enter']);

export const actionHeld = () => held.key || held.mouse || held.touch;
export function takePress() {
  const p = pressed;
  pressed = false;
  return p;
}

export function movement() {
  let x = stick.x, y = stick.y;
  for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; }
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}

export function releaseAll() {
  keys.clear();
  held.key = held.mouse = held.touch = pressed = false;
  endStick();
}

let joy, knob;
function endStick() {
  stick.id = null;
  stick.x = stick.y = 0;
  joy?.classList.remove('on');
}

/** handlers: active() tells whether the world accepts input, escape(), item(id). */
export function initInput({ canvas, action, joystick, active, escape, item }) {
  joy = joystick;
  knob = joystick.firstElementChild;
  const items = { KeyZ: 'coffee', KeyX: 'honey', KeyC: 'mayo' };
  const press = (source) => { held[source] = true; pressed = true; };

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') { escape(); return; }
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (MOVE[e.code]) keys.add(e.code);
    else if (ACTION.has(e.code)) { if (!e.repeat) press('key'); }
    else if (items[e.code]) { if (!e.repeat) item(items[e.code]); }
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (ACTION.has(e.code)) held.key = false;
  });
  addEventListener('blur', releaseAll);

  const touchMode = (on) => document.body.classList.toggle('touch', on);
  touchMode(matchMedia('(pointer: coarse)').matches);
  addEventListener('pointerdown', (e) => touchMode(e.pointerType === 'touch'), true);

  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    if (e.pointerType !== 'touch') { if (e.button === 0 || e.button === 2) press('mouse'); return; }
    if (stick.id !== null) return;
    stick.id = e.pointerId;
    stick.x0 = e.clientX;
    stick.y0 = e.clientY;
    joy.style.left = `${e.clientX}px`;
    joy.style.top = `${e.clientY}px`;
    knob.style.transform = '';
    joy.classList.add('on');
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    const R = 46;
    let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    const dead = d < 8;
    stick.x = dead ? 0 : dx / R;
    stick.y = dead ? 0 : dy / R;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const up = (e) => {
    if (e.pointerId === stick.id) endStick();
    if (e.pointerType !== 'touch') held.mouse = false;
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  action.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (active()) press('touch');
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) action.addEventListener(type, () => { held.touch = false; });
  action.addEventListener('contextmenu', (e) => e.preventDefault());
}
