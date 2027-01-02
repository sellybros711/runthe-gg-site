/* Run The Course: one thumb.
 *
 * Drag anywhere for a floating joystick. Tap to travel there. WASD or the
 * arrow keys on a desktop, where a mouse drag steers too, with no joystick drawn. Only the first finger counts: no pinch, no second
 * touch. Every input becomes a command for the sim, and only when it changes
 * (the stick is 16 headings), so a shift's command log stays small.
 *
 * over(node, fn) puts a piece of the HUD on top of the ground: a tap on it is
 * fn's and never the ground's, and a drag that starts on it is still the stick.
 * The keys are left alone while somebody types, and while busy() says the
 * course is not in front. */
export function createInput(el, stick, { onDir, onTap, onLeave, busy }) {
  let id = null, ox = 0, oy = 0, moved = false, t0 = 0, heading = -1;
  const keys = new Set();
  const DEAD = 12;
  function setDir(h) { if (h !== heading) { heading = h; onDir(h); } }
  function fromVec(dx, dy) { return ((Math.round(Math.atan2(-dy, dx) / (Math.PI / 8)) % 16) + 16) % 16; }
  function listen(node, tap) {
    node.addEventListener('pointerdown', e => {
      if (id !== null) return;
      id = e.pointerId; ox = e.clientX; oy = e.clientY; moved = false; t0 = e.timeStamp;
      try { node.setPointerCapture(id); } catch (err) {}
    });
    node.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy);
      if (!moved && d < DEAD) return;
      moved = true;
      const k = Math.min(1, 44 / d);
      if (e.pointerType !== 'mouse') stick.style.display = 'block';   // the stick is a thumb's: a mouse has its own pointer to look at
      stick.style.transform = 'translate(' + (ox - 56) + 'px,' + (oy - 56) + 'px)';
      stick.firstElementChild.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)';
      setDir(fromVec(dx, dy));
    });
    function up(e) {
      if (e.pointerId !== id) return;
      id = null; stick.style.display = 'none';
      if (moved) setDir(-1);
      else if (e.type === 'pointerup' && e.timeStamp - t0 < 600) tap(e.clientX, e.clientY, e.pointerType === 'touch');
    }
    node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
    /* A TOUCH THAT STARTS HERE IS DEALT WITH HERE. After a tap a phone sends one more click, to whatever is under the finger by then:
       a sheet the tap has just opened had one of its buttons pressed, or was closed. Saying the touch is used up is what stops it. */
    node.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  listen(el, onTap);
  el.addEventListener('contextmenu', e => e.preventDefault());
  const MAP = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  function keyDir() {
    let x = 0, y = 0;
    for (const k of keys) { x += MAP[k][0]; y += MAP[k][1]; }
    setDir(x || y ? fromVec(x, y) : -1);
  }
  /* where the key really went: a text box, a button, or the course */
  const hit = e => { const t = e.composedPath ? e.composedPath()[0] : e.target; return t && t.closest ? t : document.body; };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || hit(e).closest('input,textarea,select,[contenteditable]') || (busy && busy())) return;
    if (e.code === 'Space' && hit(e).closest('button,summary,a')) return;   // Space presses the button that has the keyboard
    if (e.code === 'Space' || e.code === 'KeyE') { onLeave(); e.preventDefault(); return; }
    if (!MAP[e.code] || e.repeat) return;
    keys.add(e.code); keyDir(); e.preventDefault();
  });
  addEventListener('keyup', e => { if (keys.delete(e.code)) keyDir(); });
  addEventListener('blur', () => { keys.clear(); if (id === null) setDir(-1); });
  return { over: listen, release() { keys.clear(); id = null; stick.style.display = 'none'; setDir(-1); } };
}
