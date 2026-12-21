/* Run The Pub: the small moments (the owner, 2026-12-13: "a cozy phone game that you don't want to put down").
 *
 * Coins that hop to the cash, a glass that slides to its guest, sparkles on a perfect pour, a card that counts up, a
 * soft buzz. All of it is drawing over the room: nothing here is read by the sim, and a phone set to reduced motion
 * gets the end state at once. Every piece is placed with left and top, so its animation is free to use transform. */
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const isCalm = () => calm.matches;

/* a soft buzz. Android only: an iPhone browser has no vibrate, and nothing is lost */
export function buzz(pattern) { try { if (!calm.matches && navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }

function spot(layer, cls, x, y, html) {
  const el = document.createElement('i'); el.className = cls; el.setAttribute('aria-hidden', 'true');
  el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
  if (html) el.innerHTML = html;
  layer.appendChild(el);
  return el;
}
const mid = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

/* COINS hop from a guest to the cash readout, one after another. `land` runs as the first one arrives. */
export function coins(layer, from, toEl, n, land) {
  if (calm.matches || !toEl) { land && land(); return; }
  const to = mid(toEl), dx = to.x - from.x, dy = to.y - from.y;
  for (let i = 0; i < n; i++) {
    const el = spot(layer, 'coin', from.x, from.y), side = (i % 2 ? 1 : -1) * (14 + i * 5);
    const a = el.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: 'translate(calc(-50% + ' + side + 'px),calc(-50% - 30px)) scale(1)', opacity: 1, offset: 0.25 },
      { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.7)', opacity: 1, offset: 0.92 },
      { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.2)', opacity: 0 },
    ], { duration: 620, delay: i * 70, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'backwards' });
    a.onfinish = () => { el.remove(); if (i === 0 && land) land(); };
  }
}

/* A GLASS slides from your hand to the guest, and lands with a small bounce */
export function slide(layer, art, from, to) {
  if (calm.matches) return;
  const el = spot(layer, 'slideG', from.x, from.y, art), dx = to.x - from.x, dy = to.y - from.y;
  const end = 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px))';
  el.animate([
    { transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 },
    { transform: 'translate(calc(-50% + ' + dx * 0.5 + 'px),calc(-50% + ' + (dy * 0.5 - 16) + 'px)) scale(1.05)', opacity: 1, offset: 0.45 },
    { transform: end + ' scale(1)', opacity: 1, offset: 0.72 },
    { transform: end + ' scale(1.18,.84)', opacity: 1, offset: 0.8 },
    { transform: end + ' scale(1)', opacity: 1, offset: 0.9 },
    { transform: end + ' scale(1)', opacity: 0 },
  ], { duration: 560, easing: 'ease-out' }).onfinish = () => el.remove();
}

/* SPARKLES burst out from a point: a perfect pour, the goal, a new chapter */
export function sparkle(layer, x, y, n, spread) {
  if (calm.matches) return;
  const R = spread || 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.4, r = R * (0.6 + ((i * 7) % 5) / 8);
    const el = spot(layer, 'spark', x, y);
    el.animate([
      { transform: 'translate(-50%,-50%) scale(0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(calc(-50% + ' + Math.cos(a) * r * 0.7 + 'px),calc(-50% + ' + Math.sin(a) * r * 0.7 + 'px)) scale(1.1) rotate(90deg)', opacity: 1, offset: 0.5 },
      { transform: 'translate(calc(-50% + ' + Math.cos(a) * r + 'px),calc(-50% + ' + (Math.sin(a) * r + 8) + 'px)) scale(0) rotate(180deg)', opacity: 0 },
    ], { duration: 620 + (i % 3) * 90, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
  }
}

/* A NUMBER counts up to what it is */
export function countTo(el, to, fmt, ms, done) {
  if (calm.matches || !ms) { el.textContent = fmt(to); done && done(); return () => {}; }
  let t0 = 0, stop = false;
  const f = (now) => {
    if (stop) return;
    if (!t0) t0 = now;
    const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) * (1 - k) * (1 - k);
    el.textContent = fmt(Math.round(to * e));
    if (k < 1) requestAnimationFrame(f); else done && done();
  };
  el.textContent = fmt(0); requestAnimationFrame(f);
  return () => { if (!stop) { stop = true; el.textContent = fmt(to); done && done(); } };
}

/* A CARD COMES IN A LINE AT A TIME. `steps` is a list of [element, delay in ms, what to do as it lands]. A tap on the
   card shows the rest at once. Returns the skip. */
export function reveal(root, steps) {
  if (calm.matches) { for (const s of steps) s[2] && s[2](true); return () => {}; }
  const anims = [], timers = [], ends = [];
  let over = false;
  for (const [el, delay, land] of steps) {
    if (el) anims.push(el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
    /* a skip always lands the step again, quick, so a count that was part way ends on its number */
    if (land) { ends.push(() => land(true)); timers.push(setTimeout(() => { if (!over) land(false); }, delay)); }
  }
  const skip = () => {
    if (over) return; over = true;
    root.removeEventListener('pointerdown', skip, true);
    for (const a of anims) { try { a.finish(); } catch (e) {} }
    for (const t of timers) clearTimeout(t);
    for (const end of ends) end();
  };
  root.addEventListener('pointerdown', skip, true);
  return skip;
}

/* THE DAY TURNS: the screen dips through warm dark and comes back */
export function veil(el, ms) {
  if (calm.matches || !el) return;
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: ms || 700, easing: 'ease-in-out' });
}
