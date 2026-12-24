/* Run The Pub: names we will not put over the door. `sim.js` asks this when a name is given to the pub or the dog, so the page and the server
 * give the same answer. The words are here and nowhere else, and none of them is ever shown.
 *
 * WHAT IS HELD BACK is slurs and strong profanity. Pub-sign words are let through on purpose: cock, ass, dick, hell, damn, bastard, bollocks.
 * A word is matched whole, so Scunthorpe, Cockburn and Dickens are fine. It is also matched through the usual dodges: capitals,
 * letters said over again, 0 for o and the rest of those swaps, letters spaced or dotted apart, a word cut in two. */

/* anywhere in a word: no ordinary word holds one of these, but for the few in FINE */
const ANY = 'fuck phuck cunt nigger nigga faggot raghead towelhead golliwog cocksuck';
/* the word itself, or more than one of it. Slurs that sit inside innocent words: spice, raccoon, gobbledygook */
const WHOLE = 'fag spic coon kike gook chink paki wog wetback beaner gyppo tranny retard retarded spastic spaz kaffir hitler nazi rapist rape kkk fuk fck fcuk fvck fuking kunt';
/* the word and what is built on it */
const STEM = 'shit bullshit bitch biatch whore slut twat wank jizz pussy asshole arsehole dickhead dildo blowjob';
const ENDS = '(s|z|es|er|ers|ed|ing|in|y|ty|ies|head|heads|face|hole|house)?';
const FINE = /scunthorpe|snigger|shitt?ake|shiitake|pussy ?cat|twatt\b/g;

const SWAP = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
/* each letter may be said again and again. One that is doubled in the word must be doubled here: Niger is a country */
const said = (w) => w.replace(/(.)\1*/g, (run, c) => (run.length > 1 ? c + '{' + run.length + ',}' : c + '+'));
const any = new RegExp(ANY.split(' ').map(said).join('|'));
const whole = new RegExp('^(' + WHOLE.split(' ').map(said).join('|') + ')[sz]*$|^(' + STEM.split(' ').map(said).join('|') + ')' + ENDS + '$');

export function badName(text) {
  const t = String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[013457 8@$!|]/g, (c) => SWAP[c] || c).replace(FINE, ' ');
  const words = t.replace(/['’]/g, '').split(/[^a-z]+/).filter(Boolean), tries = words.slice();
  /* letters set apart, f u c k, and a word cut in two, wet back */
  let run = ''; for (const w of words.concat('--')) { if (w.length === 1) run += w; else { if (run.length > 1) tries.push(run); run = ''; } }
  for (let i = 1; i < words.length; i++) tries.push(words[i - 1] + words[i]);
  return tries.some((w) => any.test(w) || whole.test(w));
}
