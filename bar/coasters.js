/* Run The Pub: what a coaster is and its colour. The board on the wall needs no more than this (`render.js`), and the pictures (`icons.js`) are for
 * the cards, so the home does not wait for them. */
export const COASTER_COL = { beer: '#2f6b3f', shot: '#9a3a1e', mixed: '#1f6a86', wine: '#7a1f3c', rocks: '#7a4a1c', cocktail: '#553a8a', regular: '#c8407a', night: '#c98a1c' };
/* which family a coaster belongs to: its drink's line, or a regular's, or a big night's */
export const coasterKind = (cfg, c) => c.kind === 'drink' ? cfg.menu.family[cfg.drinks[c.of].line] : c.kind;
