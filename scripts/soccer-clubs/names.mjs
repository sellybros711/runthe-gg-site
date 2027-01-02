// Run The Pitch club pool: a man's shown name. Wikidata labels are open to anyone, and the English
// one is where vandals write ("Guido Carrillo EL GOAT", "Umut burugudut bulut"), or where they swap
// in another man's name. The other languages almost always still read right.
//
// fixName() is what build.mjs ships: config name_fix by Wikidata id first (read from the other
// languages by hand), then a disambiguator Wikidata leaves in a label is dropped ("Alessandro
// Romano (footballer, born 2006)"). nameProblems() is what check.mjs fails on: a name a player
// should never see.
const PARTICLES = new Set(('de da das do dos di del della dal dei der den des du van von te ten ter la le el lo los las y i e à ' +
  'bin ibn al ben af av zu und op het of').split(' '));

// The English label, unless the other languages outvote it: when no other language shares it, two
// or more agree on another name, and the two share no word, the English one was swapped (Jordan
// Spence labelled "Sebastian romero"). Sharing a word means a spelling or order difference ("Son
// Heung-min"), which keeps the English form.
const fold = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
export function agreedName(name, labels) {
  if (!labels) return name;
  const others = Object.entries(labels).filter(([l]) => l !== 'en').map(([, v]) => v);
  const count = {};
  for (const v of others) count[fold(v)] = (count[fold(v)] || 0) + 1;
  const en = fold(name);
  if (count[en]) return name;
  const [top, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [];
  if (!top || n < 2) return name;
  const words = new Set(en.split(' '));
  if (top.split(' ').some((w) => words.has(w))) return name;
  return labels.mul && fold(labels.mul) === top ? labels.mul : others.find((v) => fold(v) === top);
}

export function fixName(id, name, cfg, labels) {
  if (cfg.name_fix && cfg.name_fix[id]) return cfg.name_fix[id];
  return String(agreedName(name, labels)).replace(/\s*\((?:[^)]*\b(?:footballer|soccer player|born \d{4})\b[^)]*)\)\s*$/i, '').trim();
}

// a hyphen or the long dash (built from its code, since this repo bans the character itself)
const SPACED_DASH = new RegExp('\\s[-' + String.fromCharCode(8211) + ']\\s|\\s-$');

export function nameProblems(name) {
  const why = [];
  if (/\d/.test(name)) why.push('a digit');
  if (/[()\[\]{}"“”]/.test(name)) why.push('brackets or quotes');
  if (SPACED_DASH.test(name)) why.push('a spaced dash');
  name.split(/\s+/).forEach((w, i) => {
    const letters = w.replace(/[^\p{L}]/gu, '');
    if (letters.length >= 3 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) why.push(`"${w}" in capitals`);
    const low = /^\p{Ll}/u.test(w) && !/^(d'|l'|o')/i.test(w);
    if (low && (i === 0 || !PARTICLES.has(w.toLowerCase()))) why.push(`"${w}" in lower case`);
    // a look-alike letter from another alphabet ("Αrda" with a Greek capital alpha)
    if (/\p{Script=Latin}/u.test(w) && /[\p{Script=Greek}\p{Script=Cyrillic}]/u.test(w)) why.push(`"${w}" mixes alphabets`);
  });
  return why;
}
