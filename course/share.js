/* Run The Course: the share card (the owner's pre-launch plan, 2026-12-01: "Share card"). A picture of the day to
 * send: a snapshot of the course, its name, the day's result and four numbers. Loaded only when Share is tapped.
 *
 *   nameOk(name)              false for a name with a blocked word in it (the same list and folding as the site's
 *                             runtour_clean_name, supabase/39): a shared card is seen by others, so such a name
 *                             is printed as "My course" (the hub's standing rule, 2026-12-01)
 *   drawCard(view, d)         a 1080 x 1350 canvas: view is the course's own canvas, d the day's numbers
 *   shareCard(canvas, title)  the phone's share sheet with the picture, or a download where there is none
 *
 * The card names runthe.gg, the site, not this page: the game stays unlisted until the owner launches it. */

const BLOCKED = ['fuck', 'shit', 'bitch', 'cunt', 'asshole', 'dick', 'pussy', 'cock', 'whore', 'slut', 'bastard', 'twat', 'wank', 'jizz',
  'nigger', 'nigga', 'chink', 'spic', 'kike', 'gook', 'wetback', 'beaner', 'tranny', 'paki', 'retard', 'faggot', 'fag'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
export function nameOk(name) {
  const norm = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/[0-9]/g, d => LEET[d] || d);
  return !BLOCKED.some(w => norm.includes(w));
}

/* the words the gate sign may show in a shared picture: the course's name if it is clean, else nothing (the sign
   then shows the chapter's own name, as an unnamed course does) */
export const signFor = name => (name && nameOk(name) ? name : '');

const W = 1080, H = 1350, DEEP = '#173d25', GOLD = '#ffc21a', CREAM = '#fff8e6', FLAG = '#ff6a13';
const display = n => n + 'px "Lilita One", system-ui, sans-serif', text = (w, n) => w + ' ' + n + 'px Nunito, system-ui, sans-serif';
function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export function drawCard(view, d) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#2f9b45'; g.fillRect(0, 0, W, H);
  /* the course, cropped to fill its frame */
  const fx = 60, fy = 60, fw = W - 120, fh = 640;
  round(g, fx - 8, fy - 8, fw + 16, fh + 24, 36); g.fillStyle = DEEP; g.fill();
  g.save(); round(g, fx, fy, fw, fh, 28); g.clip();
  if (view && view.width) { const s = Math.max(fw / view.width, fh / view.height), w = view.width * s, h = view.height * s; g.drawImage(view, fx + (fw - w) / 2, fy + (fh - h) / 2, w, h); }
  else { g.fillStyle = '#56c45e'; g.fillRect(fx, fy, fw, fh); }
  g.restore();
  /* the name and the day */
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let size = 92; g.font = display(size);
  while (g.measureText(d.name).width > W - 140 && size > 40) { size -= 4; g.font = display(size); }
  g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = DEEP; g.strokeText(d.name, W / 2, 820); g.fillStyle = GOLD; g.fillText(d.name, W / 2, 820);
  g.font = text(900, 40); g.fillStyle = CREAM; g.fillText(d.line, W / 2, 880);
  /* four numbers */
  const tiles = d.tiles.slice(0, 4), tw = (W - 120 - 30) / 2, th = 150;
  tiles.forEach(([k, v], i) => {
    const x = 60 + (i % 2) * (tw + 30), y = 920 + Math.floor(i / 2) * (th + 24);
    round(g, x, y + 8, tw, th, 26); g.fillStyle = DEEP; g.fill();
    round(g, x, y, tw, th, 26); g.fillStyle = i === 0 ? GOLD : CREAM; g.fill();
    g.fillStyle = DEEP; g.font = display(64); g.fillText(v, x + tw / 2, y + 82); g.font = text(800, 30); g.fillStyle = 'rgba(23,61,37,.7)'; g.fillText(k, x + tw / 2, y + 124);
  });
  /* the game, and where it is */
  g.font = display(40); g.fillStyle = CREAM; g.fillText('RUN THE COURSE', W / 2, H - 56);
  g.font = text(800, 28); g.fillStyle = 'rgba(255,248,230,.8)'; g.fillText('runthe.gg', W / 2, H - 20);
  g.fillStyle = FLAG; g.beginPath(); g.moveTo(W / 2 - 250, H - 92); g.lineTo(W / 2 - 214, H - 82); g.lineTo(W / 2 - 250, H - 72); g.fill();
  return c;
}

export async function shareCard(canvas, title) {
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
  if (!blob) return 'none';
  const file = new File([blob], 'run-the-course.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'shared'; } catch (e) { return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'run-the-course.png';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}
