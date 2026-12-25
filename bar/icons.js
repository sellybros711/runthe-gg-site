/* Run The Pub: the pictures of what you pour and plate.
 *
 * Every drink, ingredient, dish and station has its own picture, drawn here as a small SVG, so an order
 * reads at a glance: a Martini is a V glass with an olive, a Mojito is a tall glass with mint, a Mule is a
 * copper mug (the owner, 2026-12-07: "graphics and imagery for each drink and food is very clear and visually
 * identifiable"). The glass is the drink's real glass, the colour is the drink's colour from config, and the
 * garnish is what sets it apart from its neighbours. Nothing loads: it is all drawn. */
import { COASTER_COL, coasterKind } from './coasters.js?v=1';
export { coasterKind };

const O = '#fff3df';                       // the outline every glass shares
const svg = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
const line = (d, w, c) => '<path d="' + d + '" fill="none" stroke="' + (c || O) + '" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" stroke-linejoin="round"/>';
const fill = (d, c, o) => '<path d="' + d + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
const box = (x, y, w, h, r, c, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';

/* garnishes */
const lime = (x, y, c) => '<path d="M' + (x - 3) + ' ' + y + 'a3 3 0 0 1 6 0z" fill="' + (c || '#8fd14f') + '" stroke="#2f6a1a" stroke-width=".7"/>';
const wheel = (x, y, c, e) => '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="' + (c || '#d9f08a') + '" stroke="' + (e || '#5a9a2a') + '" stroke-width=".9"/>';
const cherry = (x, y) => dot(x, y, 1.5, '#d8203a') + line('M' + x + ' ' + (y - 1.4) + 'q.6-2 2-2.6', 0.7, '#7a4a2a');
const olive = (x, y) => line('M' + (x - 3) + ' ' + (y - 4) + 'l5 6', 0.8, '#e8d8b0') + dot(x, y, 1.6, '#8a9a3a') + dot(x + 0.5, y - 0.3, 0.5, '#d8402a');
const peel = (x, y) => line('M' + (x - 2.5) + ' ' + y + 'q2.5-2.5 5 0', 1.5, '#ff9a2a');
const mint = (x, y) => '<path d="M' + x + ' ' + y + 'q-3-2.4-1-4.6q3 .6 1 4.6zM' + x + ' ' + y + 'q3-2.4 1.6-4.4q-3 .4-1.6 4.4z" fill="#3fae4a" stroke="#1f6a2a" stroke-width=".5"/>';
const cube = (x, y, s) => box(x, y, s || 3, s || 3, 0.6, '#f4fbff', 0.8);
const straw = (x, y) => line('M' + x + ' ' + y + 'l-1.2 7', 1.3, '#ff5a5a');
const bubbles = (x, y, c) => dot(x, y, 0.6, c || '#fff') + dot(x + 1.6, y - 2, 0.5, c || '#fff') + dot(x - 0.6, y - 4, 0.5, c || '#fff');

/* THE GLASSES. Each takes the drink's colour and returns the glass, filled. */
const G = {
  /* a beer mug with a handle and a head of foam */
  mug: (c) => fill('M6 7h10v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z', c) + fill('M5.4 5.6a1.8 1.8 0 0 1 2.2-1.8a2.4 2.4 0 0 1 4.2-.4a2.2 2.2 0 0 1 3.6.6a1.7 1.7 0 0 1 1.2 2.6H5.6z', '#fff8e8')
    + line('M16 9.5h2a1.8 1.8 0 0 1 1.8 1.8v3a1.8 1.8 0 0 1-1.8 1.8h-2', 1.7) + line('M6 7v12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7'),
  /* a pint: straight sides that open toward the top */
  pint: (c, head) => fill('M7.2 6h9.6l-1 13.6a1.5 1.5 0 0 1-1.5 1.4H9.7a1.5 1.5 0 0 1-1.5-1.4z', c) + fill('M6.9 3.6h10.2l-.2 3H7.1z', head || '#fff8e8')
    + line('M6.8 3.4h10.4l-1.2 16.2a1.5 1.5 0 0 1-1.5 1.4H9.5a1.5 1.5 0 0 1-1.5-1.4z'),
  /* a tall slim pilsner flute on a foot */
  pils: (c) => fill('M8.6 5.6h6.8l-1.4 12h-4z', c) + fill('M8.3 3h7.4l-.3 2.8H8.6z', '#fff8e8') + line('M8.2 2.8h7.6l-1.7 15h-4.2z') + line('M9 21h6M12 17.8V21'),
  /* a curvy wheat beer glass */
  weizen: (c) => fill('M8 6.2h8c.4 3.2-1 5.4-1 8.4c0 2 .4 3.6.4 5.2a1.2 1.2 0 0 1-1.2 1.2H9.8a1.2 1.2 0 0 1-1.2-1.2c0-1.6.4-3.2.4-5.2c0-3-1.4-5.2-1-8.4z', c)
    + fill('M7.9 3.2h8.2l-.1 3.2H8z', '#fff8e8') + line('M7.8 3h8.4c.5 4-1.2 7-1.2 11.600c0 2 .4 3.600.4 5.200a1.200 1.200 0 0 1-1.200 1.200H9.800a1.200 1.200 0 0 1-1.200-1.200c0-1.600.4-3.200.4-5.200c0-4.600-1.700-7.600-1.200-11.600z'),
  /* a stemmed tulip for a strong or sour beer */
  tulip: (c, head) => fill('M7.4 6.4h9.2c.6 3.800-1.400 7.600-4.600 7.600s-5.200-3.800-4.600-7.600z', c) + fill('M7.600 4h8.800l.2 2.600H7.400z', head || '#fff8e8')
    + line('M7.600 3.800h8.800c1 5-1 10.200-4.400 10.200S6.600 8.800 7.600 3.800z') + line('M12 14v6M8.600 21h6.800'),
  shot: (c) => fill('M7.600 9h8.800l-1.200 10.500H8.800z', c) + line('M6.600 5h10.800l-1.800 15.200H8.400z', 1.6),
  tall: (c) => fill('M7.300 7h9.400l-.7 12.800a1.400 1.400 0 0 1-1.400 1.300H9.400a1.400 1.400 0 0 1-1.400-1.300z', c) + line('M7 4.400h10l-.9 15.400a1.400 1.400 0 0 1-1.400 1.300H9.300a1.400 1.400 0 0 1-1.400-1.300z'),
  rocks: (c) => fill('M5.700 12h12.600l-.8 7.600a1.400 1.400 0 0 1-1.400 1.300H7.900a1.400 1.400 0 0 1-1.400-1.300z', c) + line('M5 8h14l-1.300 11.600a1.500 1.500 0 0 1-1.500 1.400H7.800a1.500 1.500 0 0 1-1.500-1.400z'),
  wine: (c) => fill('M7.500 7.400h9a4.500 4.500 0 0 1-9 0z', c) + line('M7.600 3h8.800l.3 4.400a4.700 4.700 0 0 1-9.400 0z') + line('M12 12.200V20M8.500 21h7'),
  flute: (c) => fill('M9.400 6h5.200l-.5 6.400a2.100 2.100 0 0 1-4.200 0z', c) + line('M9.200 2.600h5.600l-.6 9.800a2.200 2.200 0 0 1-4.400 0z') + line('M12 14.600V20M9 21h6'),
  martini: (c) => fill('M6.400 6.400h11.200L12 12.200z', c) + line('M4 4h16l-8 8.400z') + line('M12 12.400V20M8.500 21h7'),
  coupe: (c) => fill('M5.800 7.600h12.400a6.200 4.600 0 0 1-12.400 0z', c) + line('M5 5.600h14a7 6.600 0 0 1-14 0z') + line('M12 12.400V20M8.500 21h7'),
  snifter: (c) => fill('M6.600 11h10.800a5.400 5 0 0 1-10.800 0z', c) + line('M8.200 4.600h7.600c2.600 3.600 2.400 11.600-3.800 11.600S5.600 8.200 8.200 4.600z') + line('M12 16.200V20M9 21h6'),
  copper: (c) => fill('M6 6.400h10v13a1.600 1.600 0 0 1-1.600 1.600H7.600A1.600 1.600 0 0 1 6 19.400z', '#c8703a') + fill('M6 6.400h10v2.400H6z', c) + line('M16 9.500h2a1.800 1.800 0 0 1 1.800 1.800v3a1.800 1.800 0 0 1-1.800 1.800h-2', 1.7, '#e89a5a')
    + line('M6 6.400h10v13a1.600 1.600 0 0 1-1.600 1.600H7.600A1.600 1.600 0 0 1 6 19.400z', 1.4, '#f2b47a') + line('M8.500 11v7M11 11v7M13.500 11v7', 0.6, '#9a4a1a'),
};

/* EVERY DRINK AND DISH, by id. `c` is its colour in config. */
const DRINK = {
  lager:   (c) => G.mug(c),
  amber:   (c) => G.pint(c),
  dark:    (c) => G.pint(c, '#e8c89a'),
  pils:    (c) => G.pils(c) + bubbles(11.600, 15, '#fffbe0'),
  wheat:   (c) => G.weizen(c) + wheel(16.800, 4, '#ffe66a', '#c9a020'),
  gusgold: (c) => G.mug(c) + '<path d="M11 10.400l1 2.200 2.400.3-1.800 1.600.5 2.400-2.100-1.200-2.100 1.200.5-2.400-1.800-1.600 2.400-.3z" fill="#fff8e8"/>',
  ipa:     (c) => G.pint(c) + '<path d="M12 9.600c2 1.200 2.600 3.400 0 6.800c-2.600-3.400-2-5.600 0-6.800z" fill="#5aa03a" stroke="#2a5a1a" stroke-width=".6"/>' + line('M12 11.500v3.600M10.800 12.800l1.200 1 1.200-1', 0.5, '#2a5a1a'),
  cider:   (c) => G.pint(c, '#fdf6d8') + dot(12, 13.500, 2.600, '#d8302a') + line('M12 10.800q.4-1.200 1.400-1.500', 0.8, '#5a3a1a') + fill('M12.400 10.300q1.600-.8 2.200.4q-1.400.6-2.200-.4z', '#5aa03a'),
  light:   (c) => G.pils(c),
  stout:   (c) => G.tulip(c, '#d8b890'),
  sour:    (c) => G.tulip(c, '#ffe6dc') + cherry(17.600, 5),
  shot:    (c) => G.shot(c),
  tequila: (c) => G.shot(c) + lime(16.600, 5.200) + line('M6.600 5h10.800', 2, '#ffffff'),
  cinnamon: (c) => G.shot(c) + line('M14 2.500l-3.500 9', 1.700, '#9a5a2a') + fill('M9 15.500q1.500-3 3 0q-1.500 2.400-3 0z', '#ffb03a'),
  water:   () => G.tall('#9fdcff') + cube(9, 9) + cube(12.200, 12.600) + cube(9.400, 15.600),
  rumcoke:       (c) => G.tall(c) + cube(9, 8.500) + cube(12.300, 11.500) + lime(16.200, 4.600) + straw(14.500, 1.500),
  vodsoda:       (c) => G.tall(c) + cube(9, 8.500) + cube(12.300, 12) + bubbles(10.500, 18.500, '#ffffff') + lime(16.200, 4.600),
  whiskeyginger: (c) => G.tall(c) + cube(9, 8.500) + cube(12.300, 12) + bubbles(10.500, 18.500, '#fff3c8') + straw(14.500, 1.500),
  gintonic:      (c) => G.tall(c) + cube(9, 8.500) + cube(12.300, 12) + wheel(11.200, 16.800) + bubbles(14.500, 17, '#ffffff'),
  margarita:     (c) => G.coupe(c) + line('M5 5.600h14', 2.200, '#ffffff') + lime(17.600, 5.400),
  housered:   (c) => G.wine(c),
  housewhite: (c) => G.wine(c),
  rose:       (c) => G.wine(c),
  prosecco:   (c) => G.flute(c) + bubbles(11.600, 11, '#ffffff'),
  pinot:      (c) => G.wine(c),
  chard:      (c) => G.wine(c),
  sauv:       (c) => G.wine(c),
  cab:        (c) => G.wine(c),
  champagne:  (c) => G.flute(c) + bubbles(11.600, 11, '#ffffff') + '<path d="M17.500 3l.6 1.400 1.400.6-1.400.6-.6 1.400-.6-1.400-1.400-.6 1.400-.6z" fill="#ffe9a0"/>',
  bourbon: (c) => G.rocks(c) + cube(9.200, 10.500, 5.200),
  scotch:  (c) => G.rocks(c),
  irish:   (c) => G.rocks(c) + cube(7.600, 11.500, 3.600) + cube(12.400, 13, 3.600),
  rye:     (c) => G.rocks(c) + cube(9.200, 10.500, 5.200) + peel(15.500, 8.800),
  mezcal:  (c) => G.rocks(c) + wheel(17.400, 8.400, '#ffb03a', '#c9701a'),
  cognac:  (c) => G.snifter(c),
  oldfash:   (c) => G.rocks(c) + cube(8, 11, 5) + peel(15, 9.200) + cherry(15.600, 15.500),
  martini:   (c) => G.martini(c) + olive(12.600, 7.800),
  mojito:    (c) => G.tall(c) + cube(9, 9.500) + lime(11, 16.500) + mint(12, 6.200) + mint(14.500, 7),
  mule:      (c) => G.copper(c) + lime(8.500, 6.400) + mint(12.500, 6),
  daiquiri:  (c) => G.coupe(c) + wheel(17.800, 5.800),
  cosmo:     (c) => G.martini(c) + peel(15, 5.200),
  spritz:    (c) => G.wine(c) + cube(10, 6.200, 2.600) + '<path d="M13.200 4.400a3 3 0 0 1 4.600 3.600z" fill="#ff9a2a" stroke="#c9601a" stroke-width=".6"/>',
  sour2:     (c) => G.rocks(c) + fill('M5.600 11h12.800l-.2 2H5.800z', '#fff6dc') + cherry(12, 10.800),
  negroni:   (c) => G.rocks(c) + cube(9.200, 11, 5) + peel(14.500, 9),
  espresso:  (c) => G.martini(c) + fill('M6.600 6.400h10.800l-1.300 1.400H7.900z', '#e8cfa8') + dot(10.600, 6.800, 0.7, '#3a2216') + dot(12, 6.600, 0.7, '#3a2216') + dot(13.400, 6.800, 0.7, '#3a2216'),
  manhattan: (c) => G.coupe(c) + cherry(12, 9),
  wings: () => fill('M2.500 15h19l-2 5.500h-15z', '#e8e2d6') + line('M2.500 15h19', 1.200, '#ffffff')
    + '<path d="M5 12.500c0-2.400 3.400-3.400 5-1.600l3.600 2.600c.8.6.2 1.800-.8 1.500H7.500C6 15 5 14 5 12.500z" fill="#d9642e" stroke="#8a3214" stroke-width=".7"/>'
    + '<path d="M11.500 9.500c.6-2.200 4-2.600 5.200-.600l2.300 3.600c.5.900-.5 1.700-1.300 1.200l-4.800-1.700c-1.100-.4-1.700-1.400-1.400-2.500z" fill="#c0502a" stroke="#8a3214" stroke-width=".7"/>'
    + dot(18.700, 12.900, 1, '#fff3df') + dot(13.700, 14.600, 1, '#fff3df') + box(15.500, 13.200, 1.300, 5, 0.5, '#8fc46a'),
  fries: () => line('M8.200 11V4.500M10.600 11V3M13 11V4M15.400 11V5.200M11.800 11V5.800', 2, '#f2c14e') + fill('M6 10h12l-1.800 11H7.800z', '#d8262b') + line('M9.500 13.500l-.5 4.500M12 13.500v4.500M14.500 13.500l.5 4.500', 0.8, '#ffb0a8'),
  charcuterie: () => box(2, 13, 20, 5.500, 2, '#a8743e') + line('M3 17.400h18', 0.8, '#6a4420') + '<path d="M4 9.500h5l-1 4H4z" fill="#f6d86a" stroke="#c9a030" stroke-width=".6"/>' + dot(6, 11.200, 0.5, '#c9a030')
    + dot(12, 11.200, 2.300, '#c2473a') + dot(11.600, 10.800, 0.4, '#f6d8c8') + dot(12.800, 11.800, 0.4, '#f6d8c8') + dot(16, 11.600, 2.100, '#b03a30') + dot(16.300, 11.300, 0.4, '#f6d8c8')
    + dot(19.600, 12.200, 1, '#6a3a8a') + dot(20.200, 10.800, 1, '#6a3a8a') + dot(18.900, 10.500, 1, '#6a3a8a'),
};

/* which glass a drink goes in when it has no picture of its own (a drink added to config later) */
const fallback = (D) => D.kind === 'shot' ? G.shot(D.color) : D.kind === 'mixed' ? G.tall(D.color) + cube(9, 9) : D.kind === 'wine' ? (D.fizz ? G.flute(D.color) : G.wine(D.color))
  : D.kind === 'rocks' ? G.rocks(D.color) : D.kind === 'cocktail' ? (D.glass === 'tall' ? G.tall(D.color) : D.glass === 'mug' ? G.copper(D.color) : D.glass === 'rocks' ? G.rocks(D.color) : D.glass === 'coupe' ? G.coupe(D.color) : G.martini(D.color))
  : G.pint(D.color);

export function drinkArt(cfg, id) {
  const D = cfg.drinks[id];
  if (!D) return svg(line('M3.500 7h7l-1 13h-5zM13 5h7.500l-1.200 15h-5.100z') + line('M5 17h4M14.500 17h4.500', 1.400, '#f2c14e'));
  return svg(DRINK[id] ? DRINK[id](D.color) : fallback(D));
}

/* THE INGREDIENTS at a recipe station: a bottle in its own shape and colour, the soda gun, fruit, a jug */
const bottle = (glass, label, cap, liquid) => fill('M9 9.500c0-1.600 1.500-2 1.500-3.500V3.500h3V6c0 1.500 1.500 1.900 1.500 3.500V20a1.200 1.200 0 0 1-1.200 1.200h-3.600A1.200 1.200 0 0 1 9 20z', glass)
  + (liquid ? fill('M9 12h6v8a1.200 1.200 0 0 1-1.200 1.200h-3.600A1.200 1.200 0 0 1 9 20z', liquid, 0.9) : '') + box(9, 12.500, 6, 4.600, 0.4, label) + box(10.200, 2, 3.600, 1.800, 0.5, cap)
  + line('M9 9.500c0-1.600 1.500-2 1.500-3.500V3.500h3V6c0 1.500 1.500 1.900 1.500 3.500V20a1.200 1.200 0 0 1-1.200 1.200h-3.600A1.200 1.200 0 0 1 9 20z', 1);
const square = (glass, label, cap) => fill('M8 9h8v11a1.200 1.200 0 0 1-1.200 1.200H9.200A1.200 1.200 0 0 1 8 20z', glass) + fill('M10.500 4h3v5h-3z', glass) + box(8, 12, 8, 5, 0.3, label) + box(10.200, 2.400, 3.600, 1.800, 0.5, cap)
  + line('M10.500 4h3v5H16v11a1.200 1.200 0 0 1-1.200 1.200H9.200A1.200 1.200 0 0 1 8 20V9h2.500z', 1);
const gun = (c) => line('M4 21c0-6 4-7 6-11', 2.400, '#3a3a3a') + box(8.500, 3, 8, 9, 2, '#c8ced4') + box(10, 4.500, 5, 2.200, 0.6, c) + dot(11.200, 9, 0.9, '#3a3a3a') + dot(13.800, 9, 0.9, '#3a3a3a') + fill('M11 12h3l-.5 2.500h-2z', '#8a9298') + line('M12.500 15.500v5', 1.600, c);
const fruit = (c, e) => '<circle cx="12" cy="12.500" r="7" fill="' + c + '" stroke="' + e + '" stroke-width="1.600"/>' + line('M12 6.500v12M6.800 9.500l10.400 6M17.200 9.500l-10.400 6', 0.7, '#ffffff') + dot(12, 12.500, 1, '#ffffff');
const jug = (c) => fill('M7.500 8h9v12a1.200 1.200 0 0 1-1.200 1.200H8.700A1.200 1.200 0 0 1 7.500 20z', c) + line('M7.500 5h9v15a1.200 1.200 0 0 1-1.200 1.200H8.700A1.200 1.200 0 0 1 7.500 20z', 1.200) + box(9, 2.800, 6, 2.200, 0.6, '#fff3df') + line('M16.500 9h2v6h-2', 1.300);
const ING = {
  rum:        () => bottle('#7a4a22', '#f6e7c0', '#2a1a10'),
  vodka:      () => bottle('#dfeef4', '#3a6ad8', '#c8ced4'),
  whiskey:    () => square('#b8702a', '#1a110e', '#1a110e'),
  gin:        () => square('#9fd8c8', '#fff3df', '#c8ced4'),
  tequila:    () => bottle('#efe3b0', '#3f9a4a', '#c9a030'),
  bourbon:    () => square('#a85a1e', '#f6e7c0', '#7a1a12'),
  rye:        () => square('#8a4a1a', '#2f6a3a', '#1a110e'),
  triplesec:  () => bottle('#f6c078', '#ff7a1a', '#ff7a1a'),
  dryverm:    () => bottle('#4a7a3a', '#f6f0dc', '#c9a030'),
  sweetverm:  () => bottle('#3a1a16', '#c0202a', '#c9a030'),
  campari:    () => bottle('#d0202a', '#fff3df', '#1a3a8a'),
  aperol:     () => bottle('#ff7a1a', '#fff3df', '#1a3a8a'),
  coffee:     () => bottle('#2a160c', '#e8b84a', '#e8b84a'),
  bubbly:     () => bottle('#2f5a2a', '#f3e6a8', '#e8c860'),
  cola:       () => gun('#5a2a14'),
  soda:       () => gun('#bfe6ff'),
  tonic:      () => gun('#ffe66a'),
  gingerale:  () => gun('#e8c47a'),
  gingerbeer: () => gun('#d89a4a'),
  lime:       () => fruit('#b8e06a', '#4a9a2a'),
  lemon:      () => fruit('#ffe66a', '#d8a820'),
  cranberry:  () => jug('#c0283a') + dot(10.500, 14, 1.300, '#ffd0d8') + dot(13.500, 16.500, 1.300, '#ffd0d8'),
  espresso:   () => fill('M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', '#fff3df') + fill('M6.200 10.800h8.600v1.600H6.200z', '#3a2216') + line('M16 11.500h1.500a2 2 0 0 1 0 4H15.800', 1.500) + line('M8.500 7.500q-1-1.500 0-3M12 7.500q-1-1.500 0-3', 1, '#c8c0b0') + line('M3.500 21.500h14', 1.400),
  syrup:      () => fill('M8.500 10h7v10.200a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z', '#fbf6e6') + fill('M10.800 2.500h2.400l.6 4.500h-3.600z', '#e8b84a') + box(8.500, 7, 7, 3, 0.8, '#e8b84a') + box(9.500, 13, 5, 4, 0.4, '#ffd98a') + line('M8.500 10h7v10.200a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z', 1),
  bitters:    () => fill('M9.500 9h5v11.200a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1z', '#5a1a10') + box(8.700, 10.500, 6.600, 7.500, 0.3, '#fbf6e6') + box(10.800, 3, 2.400, 6, 0.6, '#ffd24a') + line('M10 13h4M10 15h4', 0.7, '#5a1a10'),
};
export function ingArt(cfg, id) {
  const I = cfg.ingredients[id];
  return svg(ING[id] ? ING[id]() : I && I.gun ? gun(I.color) : I && I.juice ? jug(I.color) : bottle((I && I.color) || '#c98a3a', '#fff3df', '#2a1a10'));
}

/* THE STATIONS on the rail */
const tapHandle = (x, c) => box(x - 1.300, 3, 2.600, 7, 1.200, c) + line('M' + x + ' 10v4', 1.800, '#c8ced4') + line('M' + (x - 1.800) + ' 14h3.600', 1.600, '#c8ced4');
const STATION = {
  taps:      () => tapHandle(6, '#f2c14e') + tapHandle(12, '#d9782d') + tapHandle(18, '#6a3a1e') + box(2.500, 15.500, 19, 2.400, 1, '#8a9298') + box(4, 19.500, 16, 1.800, 0.9, '#5a6268'),
  cocktails: () => fill('M7.500 9h9l-1.300 11a1.300 1.300 0 0 1-1.300 1.100h-3.800A1.300 1.300 0 0 1 8.800 20z', '#c8ced4') + fill('M8.500 5.500h7l1 3.500h-9z', '#e2e7ec') + box(10, 2.400, 4, 3.100, 1, '#aab2b8') + line('M9.500 12.500l-.6 6', 1, '#ffffff'),
  shots:     () => fill('M3.500 13h6l-.9 7.500H4.400z', '#c98a3a') + line('M3 10.500h7l-1.100 10H4.100z', 1.300) + fill('M14.500 13h6l-.9 7.500h-4.200z', '#efe3b0') + line('M14 10.500h7l-1.100 10h-4.800z', 1.300) + fill('M9.500 5.500h5l-.7 5h-3.600z', '#d05020') + line('M9 3.500h6l-1 7.500h-4z', 1.300),
  rail:      () => gun('#5fe0ff'),
  shelf:     () => box(2, 18.500, 20, 2, 0.6, '#9a6a3a') + fill('M4 9.500h4.500v9H4zM5.200 5h2.100v4.500H5.200z', '#b8702a') + box(4, 12, 4.500, 3, 0.2, '#1a110e') + fill('M10 10.500c0-1.500 1-1.800 1-3V4.500h2v3c0 1.200 1 1.500 1 3v8h-4z', '#9a4a1a') + box(10, 13, 4, 3, 0.2, '#f6e7c0')
    + fill('M15.500 9.500H20v9h-4.500zM16.700 5h2.100v4.500h-2.100z', '#c98a3a') + box(15.500, 12, 4.500, 3, 0.2, '#fff3df'),
  fridge:    () => box(4, 2.500, 16, 19, 2, '#5a6a72') + box(5.500, 4, 13, 16, 1, '#1a2a34') + fill('M7.500 10c0-1 .7-1.200.7-2V6h1.600v2c0 .8.700 1 .700 2v8.500h-3z', '#6e1a2a') + fill('M11.500 10c0-1 .7-1.200.7-2V6h1.600v2c0 .8.700 1 .700 2v8.500h-3z', '#e8dc96')
    + fill('M15.200 10c0-1 .5-1.200.5-2V6h1.200v2c0 .8.500 1 .500 2v8.500h-2.200z', '#f2a0a8') + line('M5.500 4l4 16', 0.7, 'rgba(255,255,255,.25)') + box(18.200, 9, 1, 5, 0.5, '#c8ced4'),
};
export const stationArt = (id) => svg(STATION[id] ? STATION[id]() : '');

/* THE EMPTY GLASSES on the rack over the tray: one for each kind of glass you stock, clean and waiting */
const CLEAR = 'rgba(190,228,255,.2)';
const GLASS = {
  pint: () => fill('M7 3.600h10l-1.100 16a1.500 1.500 0 0 1-1.500 1.400H9.600a1.500 1.500 0 0 1-1.500-1.400z', CLEAR) + line('M7 3.600h10l-1.100 16a1.500 1.500 0 0 1-1.500 1.400H9.600a1.500 1.500 0 0 1-1.500-1.400z') + line('M9.600 6.500l.5 9', 1, 'rgba(255,255,255,.55)'),
  shot: () => fill('M6.600 6h10.800l-1.800 14.200H8.400z', CLEAR) + line('M6.600 6h10.800l-1.800 14.200H8.400z', 1.600) + line('M8.600 18.300h6.800', 2.400),
  tall: () => fill('M8 2.800h8l-.7 17a1.300 1.300 0 0 1-1.300 1.200h-4a1.300 1.300 0 0 1-1.300-1.200z', CLEAR) + line('M8 2.800h8l-.7 17a1.300 1.300 0 0 1-1.300 1.200h-4a1.300 1.300 0 0 1-1.300-1.200z') + line('M10.300 5.500l.3 11', 1, 'rgba(255,255,255,.55)'),
  rocks: () => fill('M5 8h14l-1.300 11.600a1.500 1.500 0 0 1-1.500 1.400H7.800a1.500 1.500 0 0 1-1.500-1.400z', CLEAR) + line('M5 8h14l-1.300 11.600a1.500 1.500 0 0 1-1.500 1.400H7.800a1.500 1.500 0 0 1-1.500-1.400z') + line('M7 18.500h10', 2.200),
  stem: () => fill('M7.600 3h8.800l.3 4.400a4.700 4.700 0 0 1-9.400 0z', CLEAR) + line('M7.600 3h8.800l.3 4.400a4.700 4.700 0 0 1-9.400 0z') + line('M12 12.200V20M8.500 21h7'),
  mug: () => G.copper('#b8622f'),
};
export const glassArt = (kind) => svg(GLASS[kind] ? GLASS[kind]() : GLASS.pint());

/* THE KEEPSAKES the regulars leave (config `regulars.list[..].keep`), the same things that hang in the room (`KEEP` in room.js) */
const KEEP = {
  glove:  () => fill('M5 13.500c-1.300-3.200-.700-5.500.800-5.700c.900-.100 1.400.700 1.600 1.700c-.200-3.300.200-5.500 1.700-5.600c1.300 0 1.700 1.300 1.700 3.700c.100-2.600.700-4.200 2-4.100c1.300.100 1.600 1.700 1.500 4.200c.400-1.900 1.100-3 2.200-2.700c1.300.400 1.400 2.100 1 4.400c-.200 1.500-.200 2.700.800 3.600c1.500 1.400 1.600 3.200.100 4.100c-1.200.700-2 .500-2.700 1.400c-1.100 1.500-2.700 2.200-5 2c-3.200-.300-4.500-3.600-5.700-7z', '#a8622c')
    + line('M7.400 9.500l1.200 4.500M10.800 7.600l.6 5M14.300 7.700l-.300 5', 0.9, '#6a3a16') + dot(12.400, 15, 2.700, '#fff3df') + line('M10.700 13.300q1 1.700 0 3.400M14.100 13.300q-1 1.700 0 3.400', 0.7, '#d8302a'),
  dart:   () => dot(12, 12, 9.500, '#1a1412') + dot(12, 12, 8, '#f6e7c0') + dot(12, 12, 5.900, '#1f8a3a') + dot(12, 12, 4.100, '#f6e7c0') + dot(12, 12, 2.100, '#c0262b') + line('M12 12l5.500-5.500', 1.500, '#ffd24a') + fill('M16.200 5.400l3.200-2.600.700 1.800 1.800.700-2.600 3.200-2.400-.500z', '#b59ad6'),
  plate:  () => box(2, 6.500, 20, 11, 1.600, '#f6f0dc') + box(3, 7.500, 18, 9, 1, '#24508f') + line('M7 14.500l1.600-5 1.600 5M7.500 13h2.200M12.500 9.500v5h2.600M17 9.500v5', 1.300, '#fff3df') + dot(5, 9, 0.6, '#1a1412') + dot(19, 9, 0.6, '#1a1412'),
  guitar: () => line('M13.500 10.500l6-6', 2.200, '#5a3420') + line('M18.200 3.800l2.200 2.200', 2.400, '#2a1a12') + dot(9.700, 14.300, 4.200, '#d98a3a') + dot(6.900, 17.100, 4.700, '#d98a3a') + dot(8.900, 15.100, 1.700, '#3a2014') + line('M5.400 18.600l13-13', 0.6, '#fff3df'),
  wheel:  () => line('M12 2.500v19M2.500 12h19M5.300 5.300l13.400 13.400M18.700 5.300L5.300 18.700', 1.700, '#8a5a30') + '<circle cx="12" cy="12" r="6.200" fill="none" stroke="#a8703a" stroke-width="2.400"/>' + dot(12, 12, 2.200, '#ffd24a'),
  shoe:   () => line('M7.200 19.500c-3.700-5.200-3.400-15 4.800-15s8.500 9.800 4.800 15', 3.900, '#aab2b8') + line('M7.200 19.500c-3.700-5.200-3.400-15 4.800-15s8.500 9.800 4.800 15', 0.9, '#5a6268') + dot(6.300, 13.500, 0.7, '#1a1412') + dot(17.700, 13.500, 0.7, '#1a1412') + dot(8.300, 7.500, 0.7, '#1a1412') + dot(15.700, 7.500, 0.7, '#1a1412'),
  page:   () => box(3, 2.500, 18, 19, 1.200, '#5a3420') + box(4.600, 4.100, 14.800, 15.800, 0.4, '#f6f0dc') + box(6, 5.500, 12, 2.200, 0.2, '#1a1412') + box(6, 9, 6, 5, 0.2, '#8a7a68') + line('M13.500 9.500h4.300M13.500 11.500h4.300M13.500 13.500h4.300M6 16h12M6 18h8', 0.9, '#8a7a68'),
  record: () => box(2.500, 2.500, 19, 19, 1.400, '#2a1a12') + dot(12, 11.500, 7.500, '#ffc83d') + '<circle cx="12" cy="11.500" r="5.600" fill="none" stroke="#c98a1c" stroke-width=".7"/><circle cx="12" cy="11.500" r="4.200" fill="none" stroke="#c98a1c" stroke-width=".7"/>' + dot(12, 11.500, 2.500, '#c0262b') + dot(12, 11.500, 0.7, '#1a1412'),
};
export const keepArt = (id) => svg(KEEP[id] ? KEEP[id]() : '');

/* THE COASTERS: a round board of pulp with a printed face. The colour of the face is the kind of drink; a regular's is
   pink with a heart, a big night's is gold. The room's board (`COASTER_COL` in coasters.js) uses the same colours. */
const NIGHT = {
  playoff:   () => '<g transform="rotate(-35 12 12)"><ellipse cx="12" cy="12" rx="9" ry="5.400" fill="#8a4a1e" stroke="#fff3df" stroke-width="1.200"/></g>' + line('M9 14.200l6-4.400M10 11.800l1.500 2M12.200 10.300l1.500 2', 1, '#fff3df'),
  bach:      () => '<circle cx="12" cy="14.500" r="5.500" fill="none" stroke="#fff3df" stroke-width="2.200"/>' + fill('M8.500 5h7l2 2.800L12 12 6.500 7.800z', '#9fe8ff') + line('M6.500 7.800h11M10.500 5L9.800 7.800 12 12l2.200-4.200L13.500 5', 0.7, '#ffffff'),
  superbowl: () => fill('M7 3.500h10v5a5 5 0 0 1-10 0z', '#fff3df') + line('M7 5H4.200c0 3 1 4.600 3.300 4.800M17 5h2.800c0 3-1 4.600-3.300 4.800', 1.500, '#fff3df') + line('M12 13.500v4', 2.200, '#fff3df') + box(7.500, 17.500, 9, 2.600, 0.6, '#fff3df'),
  stpat:     () => dot(12, 7.600, 3.500, '#5fd36a') + dot(8, 12.600, 3.500, '#5fd36a') + dot(16, 12.600, 3.500, '#5fd36a') + line('M12 11.500q.2 5 2.600 8', 1.800, '#5fd36a'),
};
const HEART = 'M12 20.500S3.500 15 3.500 9.200A4.600 4.600 0 0 1 12 6.800a4.600 4.600 0 0 1 8.500 2.400C20.500 15 12 20.500 12 20.500z';
export function coasterArt(cfg, c) {
  const D = cfg.drinks[c.of], col = COASTER_COL[coasterKind(cfg, c)];
  const pic = c.kind === 'drink' ? (DRINK[c.of] ? DRINK[c.of](D.color) : fallback(D)) : c.kind === 'regular' ? KEEP[cfg.regulars.list[c.of].keep.id]() : NIGHT[c.of]();
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#e9d3a8"/><circle cx="24" cy="24" r="21.200" fill="' + col + '"/><circle cx="24" cy="24" r="18.900" fill="none" stroke="#fff3df" stroke-width=".9" stroke-dasharray="1.500 2.200"/>'
    + '<g class="cpic" transform="translate(' + (c.kind === 'drink' ? '8.400 8) scale(1.300)' : '9.600 9.600) scale(1.200)') + '">' + pic + '</g>' + (c.kind === 'regular' ? '<g transform="translate(33 32) scale(.6)">' + '<path d="' + HEART + '" fill="#ff8ab8" stroke="#fff3df" stroke-width="2"/></g>' : '') + '</svg>';
}
/* A HEART for a regular, full or still to come */
export const heartArt = (on) => '<svg class="hrt' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + HEART + '"/></svg>';

/* UPGRADE YOUR BAR: a hammer and a wrench, crossed. Thick shapes and three tones, so it reads at thumb size */
export const toolsArt = () => svg(
  '<g transform="rotate(45 12 12)"><path d="M10.200 8.600h3.600v12a1.800 1.800 0 0 1-3.600 0z" fill="#8c98a2"/><path d="M12 .8a5 5 0 0 0-4.900 6 5 5 0 0 0 3.100 3.700h3.600a5 5 0 0 0 1-9.200v4.100L12 7.200 9.200 5.400V1.300z" transform="translate(0 .2)" fill="#dfe6ea" stroke="#5c666e" stroke-width=".9" stroke-linejoin="round"/><circle cx="12" cy="19.900" r=".9" fill="#3c444a"/></g>'
  + '<g transform="rotate(-45 12 12)"><rect x="10.200" y="7" width="3.600" height="15.600" rx="1.700" fill="#d9822b" stroke="#6b3510" stroke-width=".9"/><path d="M5.400 2.200h10.400q3 .2 3.600 3.200-1.900-.8-3.600 0V7.800H5.400z" fill="#ffd98a" stroke="#6b3510" stroke-width=".9" stroke-linejoin="round"/></g>');
