// Sewilea Studio intro. Self-contained classic script: load it in <head> before the game scripts.
// Any key or tap skips it.
(() => {
  const SIZE = 56; // the logo is a 56x56 pixel-art grid scaled up to 1200px
  const BG = '#c9d4fd', SKIN = '#ffede9', LASH = '#2a1e23', BLUSH = '#ffb4c1', HEART = '#ff7f9c';

  // Timeline in ms, counted from the moment the logo is loaded.
  const EYES = [[0, 'closed'], [1150, 'half'], [1240, 'open'], [2850, 'half'], [2900, 'closed'], [3010, 'half'], [3060, 'open'],
    [3240, 'half'], [3290, 'closed'], [3400, 'half'], [3450, 'open'], [3800, 'happy'], [4700, 'open']];
  const TEXT_AT = 1500, LETTER_GAP = 75, HAPPY_AT = 3800, END_AT = 5000, FADE = 450;

  // [x, y, width] of every letter; each one is 10 pixels tall.
  const LETTERS = [
    [6, 27, 6], [14, 27, 5], [21, 27, 9], [32, 27, 1], [35, 27, 1], [38, 27, 5], [45, 27, 5],
    [10, 38, 6], [18, 38, 3], [23, 38, 5], [30, 38, 5], [37, 38, 1], [40, 38, 5],
  ];
  const FACE = [16, 6, 23, 21];

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const makeCanvas = () => Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });

  const style = document.createElement('style');
  style.textContent = `
    #splash { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;
      background: #000; cursor: pointer; touch-action: none; transition: opacity ${FADE}ms ease-in; }
    #splash.out { opacity: 0; }
    #splash canvas { image-rendering: pixelated; opacity: 0; }
    #splash canvas.in { opacity: 1; animation: ${calm ? 'none' : 'splash-pop .7s .25s cubic-bezier(.3, 1.5, .5, 1) backwards'}; }
    @keyframes splash-pop { from { opacity: 0; transform: scale(.6); } 40% { opacity: 1; } to { transform: none; } }`;
  document.head.append(style);

  const root = document.createElement('div');
  root.id = 'splash';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'Sewilea Studio');
  const view = makeCanvas();
  root.append(view);
  // Attached to <html> because a game may keep <body> transparent while it loads.
  document.documentElement.append(root);

  const ctx = view.getContext('2d');
  const base = makeCanvas(), face = makeCanvas();
  const faceCtx = face.getContext('2d');

  function resize() {
    const px = Math.max(1, Math.floor(Math.min(innerWidth, innerHeight) * 0.75 / SIZE)) * SIZE;
    view.style.width = view.style.height = `${px}px`;
  }

  function drawEyes(mode) {
    if (mode === 'open') return;
    // Left eye coordinates; the right eye is its mirror image.
    const rect = (x, y, w, h, color) => {
      faceCtx.fillStyle = color;
      faceCtx.fillRect(x, y, w, h);
      faceCtx.fillRect(SIZE + 2 - x - w, y, w, h);
    };
    if (mode === 'half') {
      rect(24, 15, 4, 1, SKIN);
      rect(24, 16, 4, 1, LASH);
      return;
    }
    rect(24, 15, 4, 4, SKIN);
    rect(23, 16, 1, 1, SKIN);
    if (mode === 'closed') {
      rect(24, 18, 4, 1, LASH);
    } else {
      rect(25, 17, 2, 1, LASH);
      rect(24, 18, 1, 1, LASH);
      rect(27, 18, 1, 1, LASH);
      rect(23, 17, 1, 1, SKIN);
      rect(22, 18, 2, 1, BLUSH);
    }
  }

  function drawHeart(x, y) {
    ctx.fillStyle = HEART;
    ctx.fillRect(x, y, 2, 1);
    ctx.fillRect(x + 3, y, 2, 1);
    ctx.fillRect(x, y + 1, 5, 1);
    ctx.fillRect(x + 1, y + 2, 3, 1);
    ctx.fillRect(x + 2, y + 3, 1, 1);
  }

  function draw(t) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(base, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(4, FACE[1] - 2, 48, 46);

    faceCtx.drawImage(base, 0, 0);
    drawEyes(EYES.filter(([at]) => t >= at).pop()[1]);
    const happy = t - HAPPY_AT;
    const hop = !calm && happy >= 0 && happy < 640 ? Math.round(Math.sin((happy % 320) / 320 * Math.PI) * 2) : 0;
    const [fx, fy, fw, fh] = FACE;
    ctx.drawImage(face, fx, fy, fw, fh, fx, fy - hop, fw, fh);

    LETTERS.forEach(([x, y, w], i) => {
      const age = t - TEXT_AT - i * LETTER_GAP;
      if (age < 0) return;
      const drop = calm || age > 200 ? 0 : age < 60 ? 2 : age < 130 ? -1 : 0;
      ctx.drawImage(base, x, y, w, 10, x, y + drop, w, 10);
    });

    if (happy >= 0 && happy < 900) drawHeart(41, 13 - (calm ? 0 : Math.floor(happy / 180)));
  }

  let start = 0, closing = false;

  function close() {
    if (closing) return;
    closing = true;
    root.classList.add('out');
    setTimeout(remove, FADE);
  }

  function remove() {
    closing = true;
    root.remove();
    style.remove();
    removeEventListener('resize', resize);
    for (const type of BLOCKED) removeEventListener(type, block, true);
  }

  // Keep input away from the game underneath until the intro is gone.
  const BLOCKED = ['keydown', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel'];
  function block(e) {
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key))) return;
    e.stopImmediatePropagation();
    if (e.type === 'keydown') e.preventDefault();
    if (e.type === 'keydown' || e.type === 'click') close();
  }
  for (const type of BLOCKED) addEventListener(type, block, { capture: true, passive: false });
  addEventListener('resize', resize);
  resize();

  function frame(now) {
    if (!root.isConnected) return;
    start = start || now;
    const t = now - start;
    draw(t);
    view.classList.add('in');
    if (t >= END_AT) close();
    requestAnimationFrame(frame);
  }

  const logo = new Image();
  logo.onload = () => {
    const baseCtx = base.getContext('2d');
    baseCtx.imageSmoothingEnabled = false;
    baseCtx.drawImage(logo, 0, 0, SIZE, SIZE);
    requestAnimationFrame(frame);
  };
  logo.onerror = remove;
  logo.src = 'Studio_icon_big.png';
})();
