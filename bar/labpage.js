/* Run The Pub: ORIGINALS ON THE PAGE. The page of the menu a drink of your own is worked on, its questions, its name, the four critics' cards and the small tokens
 * that hop to the jar while you serve (rules 8). The close look one is made in is `maker.js` and the recipe book is `recipes.js`, both asked for from here. The rules are `lab.js`, and this sends commands and draws what they did.
 * Its own file: it comes with the rest of the shop, or before the first look inside for a pub that has a drink of its own. `lent` is the night and the page's helpers.
 *
 * Nothing here opens by itself. The way in is the menu, or the test corner on the back counter. */
import { late } from './late.js?v=15';
import { command, cashNow, nameOk, cleanName, lineOpen, menuOf, shopNow } from './sim.js?v=146';
const R = await late('./lab.js?v=32');

const SV = (d, w = 1.8) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
/* one colour and one picture a stat, everywhere: a cherry, an eye, a flame, a twist of lemon */
export const STAT = {
  taste: ['Taste', '#ff7a6b', SV('<circle cx="8" cy="16.500" r="4.200"/><circle cx="16" cy="17.500" r="3.600"/><path d="M8 12.300C9 8 12 5 16.500 3.500M16 14c0-4 0-7 .500-10.500"/>')],
  looks: ['Looks', '#6fc3ff', SV('<path d="M2.500 12C6 6.500 18 6.500 21.500 12 18 17.500 6 17.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>')],
  kick: ['Kick', '#ffa53d', SV('<path d="M12 21c4 0 6.500-2.600 6.500-6.200 0-4.300-4-5.800-4.500-11.300-3 1.500-4 4.500-3.500 7C8.500 10 8 8.500 8 7.500 6 9.500 5.500 12 5.500 14.800 5.500 18.400 8 21 12 21z"/>')],
  twist: ['Twist', '#f3dc4a', SV('<path d="M5 5c5-3 9 0 7 4s-7 4-5 8 8 4 12 1"/><path d="M8.500 6.500c2-.8 3.200.2 2.400 2"/>')],
};
const WAY = { bright: 'Bright', garden: 'Garden', tropical: 'Tropical', sweet: 'Sweet', bitter: 'Bitter', spiced: 'Spiced', smoky: 'Smoky', midnight: 'Midnight' };
const WAY_ART = {
  bright: SV('<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2"/>'), garden: SV('<path d="M12 21V11M12 13C7 13 5 10 5 6c5 0 7 3 7 7zM12 11c0-4 2-6 7-7 0 5-2 7-7 7z"/>'),
  tropical: SV('<path d="M11 21c1-5 1-8 0-12M11 9C8 5 5 5 3 7M11 9c0-4 3-6 6-5M11 9c4-2 7 0 8 3M11 9C7 9 5 11 5 14"/>'), sweet: SV('<path d="M12 20S4 15.500 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15.500 12 20 12 20z"/>'),
  bitter: SV('<path d="M4 8c3-3 5 3 8 0s5 3 8 0M4 14c3-3 5 3 8 0s5 3 8 0"/>'), spiced: SV('<path d="M12 3l2 6 6 .500-5 3.500 2 6-5-3.500L7 19l2-6-5-3.500L10 9z"/>'),
  smoky: SV('<path d="M7 21c-3-4 3-6 0-10s2-5 1-8M13 21c-3-4 3-6 0-10s2-5 1-8M19 21c-3-4 3-6 0-10"/>'), midnight: SV('<path d="M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z"/>'),
};
const GLASS = {
  rocks: ['Rocks', SV('<path d="M5 6h14l-1.200 13H6.200zM5.600 12h12.800"/>')], tall: ['Tall', SV('<path d="M7.500 3h9l-1 18h-7zM8 9h8"/>')], mug: ['Copper mug', SV('<path d="M5 6h11v13H5zM16 9h3.500v7H16"/>')],
  martini: ['Martini', SV('<path d="M3.500 4h17L12 13zM12 13v7M8 20.500h8"/>')], coupe: ['Coupe', SV('<path d="M4 5h16c0 5-4 7-8 7S4 10 4 5zM12 12v8M8 20.500h8"/>')], wine: ['Wine', SV('<path d="M7 3h10c1 6-1 10-5 10S6 9 7 3zM12 13v7M8.500 20.500h7"/>')],
};
const TRIM = {
  lime: ['Lime wheel', '<circle cx="12" cy="12" r="8" fill="#a8d860" stroke="#4f9a3a" stroke-width="2"/><path d="M12 5v14M5.900 8.500l12.200 7M18.100 8.500l-12.200 7" stroke="#eaf6c8" stroke-width="1.300"/>'], lemon: ['Lemon twist', '<path d="M6 4c8-2 12 4 6 8s-4 9 6 8" fill="none" stroke="#f6d23a" stroke-width="3.600" stroke-linecap="round"/>'],
  orange: ['Orange peel', '<path d="M5 16C5 8 11 4 19 6" fill="none" stroke="#f08a24" stroke-width="6" stroke-linecap="round"/><path d="M6 16C6 9 12 6 18 7" fill="none" stroke="#ffd9a0" stroke-width="1.500"/>'], cherry: ['Cherry', '<circle cx="11" cy="16" r="5" fill="#b0182a"/><path d="M11.500 11C12 7 14 4.500 17 3" fill="none" stroke="#6a8a3a" stroke-width="1.800"/>'],
  mint: ['Mint sprig', '<path d="M12 21V8" stroke="#4a8a3a" stroke-width="1.600"/><path d="M12 12C6 12 5 8 5 5c5 0 7 3 7 7zM12 10c0-5 3-6 7-7 0 5-2 7-7 7zM12 17c-4 0-6-2-6-4 3-1 6 0 6 4zM12 17c0-4 3-5 6-4 0 2-2 4-6 4z" fill="#5fb04a"/>'], salt: ['Salt rim', '<ellipse cx="12" cy="9" rx="8.500" ry="3.500" fill="none" stroke="#fbfaf4" stroke-width="3.200" stroke-dasharray="1.500 1"/><path d="M4 10l2 10h12l2-10" fill="none" stroke="#b8c4cc" stroke-width="1.500"/>'],
  cinnamon: ['Cinnamon stick', '<path d="M5 20L17 4M8.500 21L20 6" stroke="#9a5628" stroke-width="3.600" stroke-linecap="round"/>'], coffee: ['Coffee beans', '<g fill="#5a3018"><ellipse cx="8" cy="9" rx="3" ry="4.200" transform="rotate(30 8 9)"/><ellipse cx="16" cy="10" rx="3" ry="4.200" transform="rotate(-20 16 10)"/><ellipse cx="12" cy="17" rx="3" ry="4.200" transform="rotate(80 12 17)"/></g>'],
};
/* the recipe book on its shelf: a leather cover with brass corners, a ribbon, the pages down the side */
const BOOK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 8h27v33H10z" fill="#f4e6c4" stroke="#b9a070"/><path d="M36 10v29M34 9v31" stroke="#cdb685" stroke-width=".8"/><path d="M7 6.500A2.500 2.500 0 0 1 9.500 4H33v36H9.500A2.500 2.500 0 0 1 7 37.500z" fill="#8a3426" stroke="#4a1810" stroke-width="1.200"/><path d="M7 6.500A2.500 2.500 0 0 1 9.500 4H12v36H9.500A2.500 2.500 0 0 1 7 37.500z" fill="#6e261b"/><path d="M33 4v6l-6-6zM33 40v-6l-6 6z" fill="#e0b04a"/><path d="M17 14h11l-5.500 6.500zM22.500 20.500v5M19.500 26h6" fill="none" stroke="#f3d48a" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 40v6l-2-1.800L23 46v-6z" fill="#d8402f"/></svg>';
const trimArt = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + TRIM[k][1] + '</svg>';

/* NAMES TO START FROM, ten a direction: a list and not a generator, so none can come out wrong. `bar/test/lab.test.mjs` holds each to the filter and its length */
export const NAMES = {
  bright: ['First Light', 'Marmalade Sky', 'Window Seat', 'Clean Sheets', 'Early Bus', 'Sunday Best', 'New Shoes', 'Morning Paper', 'Tin Kettle', 'Kite String'],
  garden: ['Back Gate', 'Wet Grass', 'Potting Shed', 'Damp Socks', 'Rain Barrel', 'Green Thumbs', 'Bee Line', 'Under the Elm', 'Snail Post', 'Washing Line'],
  tropical: ['Hot Pavement', 'Loud Shirt', 'Lost Luggage', 'Borrowed Boat', 'Sand in It', 'Wrong Airport', 'Palm Reader', 'Shoes Off', 'Two Weeks Off', 'Paper Parasol'],
  sweet: ['Second Helping', 'Warm Spoon', 'Pudding First', 'Jam Jar Lid', 'Soft Landing', 'Birthday Socks', 'The Last Bun', 'Dot\'s Advice', 'Extra Custard', 'Penny Sweets'],
  bitter: ['Cold Shoulder', 'Long Memory', 'Sharp Elbows', 'Rent Day', 'Old Grudge', 'Fair Warning', 'Black Umbrella', 'The Other Shoe', 'Ruth\'s Headline', 'Tight Collar'],
  spiced: ['Warm Pockets', 'Wool Coat', 'Market Day', 'Loose Change', 'Red Scarf', 'Kettle Corner', 'Good Gossip', 'Winter Hours', 'Bonfire Coat', 'Grandad\'s Chair'],
  smoky: ['Low Embers', 'Hank\'s Coat', 'Chimney Sweep', 'Ash on Tuesday', 'Burnt Letter', 'Slow Smoke', 'Struck Match', 'Campfire Lie', 'Smoke on Sill', 'Singed Eyebrow'],
  midnight: ['Closing Time', 'Stool Two', 'Last Bus', 'Lamp Post', 'Quiet Booth', 'Late Edition', 'No Taxis', 'Owl Shift', 'Door Ajar', 'One More Song'],
};
/* what a stranger says over a thimble of it */
export const SIPS = {
  taste: ['Ooh. What\'s in that?', 'That\'s lovely, that is.', 'I\'d have a whole one.'], looks: ['Look at the color of it.', 'Too pretty to drink. Nearly.', 'Hold it up to the lamp.'],
  kick: ['Oof. There it is.', 'That\'ll wake the dog.', 'It says hello, that one.'], twist: ['Never had that before.', 'That\'s a funny one. Good funny.', 'Where did you learn that?'],
};
/* THE FOUR CRITICS, all made up: a face, their paper, what they want, and three lines for a low, a middling and a high score. A low one is always about the glass */
export const CRITICS = {
  hettie: { name: 'Hettie Plumb', paper: 'The Sunday Sip', wants: 'Comfort', art: '<circle cx="24" cy="27" r="13" fill="#f2c9a1"/><path d="M10 24C10 8 38 8 38 24z" fill="#a8483a"/><path d="M9 25h30" stroke="#f3e3c8" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="9" r="4" fill="#f3e3c8"/><circle cx="18.500" cy="29" r="4.500" fill="#fff6e0" stroke="#4a3020" stroke-width="1.800"/><circle cx="29.500" cy="29" r="4.500" fill="#fff6e0" stroke="#4a3020" stroke-width="1.800"/><circle cx="18.500" cy="29.500" r="1.500" fill="#3a2416"/><circle cx="29.500" cy="29.500" r="1.500" fill="#3a2416"/><path d="M19 36c3 2.500 7 2.500 10 0" stroke="#8a3a2a" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
    says: [['Bless you for trying. I finished it. Slowly.', 'It needs a hug. So did I, after.', 'Like a coat with one sleeve. Nearly warm.'], ['A nice glass for a wet Tuesday.', 'Good company. Not a love letter yet.', 'I\'d have it again. With a biscuit.'], ['I rang my sister. She\'s on the train.', 'Put this on my tab and my gravestone.', 'It was like coming in from the rain.']] },
  barnaby: { name: 'Barnaby Stokes', paper: 'Fair Measure', wants: 'His money\'s worth', art: '<path d="M4 48C6 36 14 35 24 35s18 1 20 13z" fill="#4a4a3a"/><circle cx="24" cy="23" r="13" fill="#e6b48a"/><path d="M11 20C11 8 37 8 37 20c-3-5-23-5-26 0z" fill="#8a8478"/><path d="M15 28c4-3 14-3 18 0-3 4-15 4-18 0z" fill="#8a8478"/><circle cx="19" cy="22" r="1.600" fill="#2a1a10"/><circle cx="29" cy="22" r="1.600" fill="#2a1a10"/><path d="M15.500 18.500l6 1M32.500 18.500l-6 1" stroke="#6a6458" stroke-width="2" stroke-linecap="round"/><path d="M38 33l5-13" stroke="#f0c040" stroke-width="3" stroke-linecap="round"/>',
    says: [['It\'s wet. That\'s all I\'ve got.', 'My tea had more to say.', 'Short drink. Long face.'], ['Fair drink. Fair glass. Fair enough.', 'Does the job. Goes home.', 'I\'ve paid more for less.'], ['I paid for two. I\'m not a man who does that.', 'Full marks. Don\'t tell the others I smiled.', 'Worth the bus fare. Both ways.']] },
  odette: { name: 'Odette Vale', paper: 'The Good Glass', wants: 'Beauty', art: '<path d="M8 40C6 14 14 6 24 6s18 8 16 34c-5 2-8-2-8-8H16c0 6-3 10-8 8z" fill="#c8ccd4"/><path d="M24 12c8 0 11 7 11 14s-5 13-11 13-11-6-11-13 3-14 11-14z" fill="#f0cdb0"/><path d="M12 22C14 10 34 10 36 22 30 17 20 17 12 22z" fill="#dfe3ea"/><path d="M17 26c2-1.500 4-1.500 5.500 0M25.500 26c2-1.500 4-1.500 5.500 0" stroke="#3a2a3a" stroke-width="1.900" fill="none" stroke-linecap="round"/><path d="M21 33.500c2-1.500 4-1.500 6 0-2 2-4 2-6 0z" fill="#a81c3a"/>',
    says: [['Somebody dressed it in the dark.', 'The glass and the drink haven\'t met.', 'It arrived. That\'s all I can say for it.'], ['Pretty. It knows it, a little.', 'Good bones. Give it a better hat.', 'I looked twice. The second time was kinder.'], ['I didn\'t want to drink it. Then I did. Then I sighed.', 'Hold it to the lamp. There. That\'s the review.', 'I\'ve asked someone to paint it.']] },
  iggy: { name: 'Iggy Thorn', paper: 'Strange Sips', wants: 'A surprise', art: '<path d="M8 22L4 14l8 1-1-9 8 5 5-9 4 9 8-5-1 9 8-1-4 8z" fill="#3a9a8a"/><circle cx="24" cy="26" r="13" fill="#c98a5a"/><path d="M12 22c4-6 20-6 24 0z" fill="#3a9a8a"/><circle cx="18.500" cy="26" r="3.400" fill="#fff"/><circle cx="29.500" cy="26" r="2.600" fill="#fff"/><circle cx="19" cy="26" r="1.700" fill="#1a1a1a"/><circle cx="29.200" cy="26" r="1.400" fill="#1a1a1a"/><path d="M17 33c4 4 11 3 13-1" stroke="#5a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/>',
    says: [['I\'ve had this. You\'ve had this. My dog\'s had this.', 'No notes. That\'s the problem.', 'I fell asleep in the middle of the sip.'], ['Ooh. Nearly weird. Go on, be weird.', 'One foot off the path. Try both.', 'It winked at me. I want it to shout.'], ['I don\'t know what happened and I want it again.', 'Stop the tape. No. Start the tape!', 'My socks match now. Explain that.']] },
};
/* why a score is what it is, from the keys the rules left (`judge` in lab.js) */
export const WHY = { cosy: 'Loves this flavor.', oddbad: 'Odd mixes worry her.', cheap: 'A fair price won him over.', dear: 'It cost more than the listed price.', dressed: 'Right glass. Right garnish.', bare: 'Wrong glass. Wrong garnish.', new: 'A new spirit and flavor together.', copy: 'I know that recipe already.', odd: 'Loves an odd mix.', cup: 'The pour was spot on.', cupbad: 'The pour was off.', pair: 'That\'s a happy marriage in a glass, love.', pairbad: 'Those two want separate tables, dear.', tech: 'Made the proper way. I checked.', techbad: 'Wrong way to make it. I\'d have sent it back.', secret: 'This is ALL WRONG. Never change it!', beat: 'Better than the first. Don\'t tell the first.', short: 'I still miss the first one.' };
/* THE LADDER, four rungs, all made up: what you are, who says so, and the card that tells you. `{n}` is the drink. The numbers are `CONFIG.originals.fame` */
const FI = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
export const RUNGS = [null,
  { name: 'Neighborhood favorite', prize: '', art: FI('<path d="M4 4.500l15-1.500 1.500 17L6 21.500z" fill="#f6ecd2" stroke="#8a6a3a" stroke-width="1.200" stroke-linejoin="round"/><path d="M7 8.500l9.500-.9M8.500 17.500l8.500-.8M8.300 15.300l5-.5" stroke="#5a4a38" stroke-width="1.500" stroke-linecap="round"/><path d="M7.600 11l4.500-.4.300 2.600-4.500.4z" fill="#c98a4a"/><circle cx="12" cy="4" r="2.100" fill="#d8402f"/>'),
    head: '{n} is a neighborhood favorite!', body: 'The whole street\'s talking.', up: ' The clipping\'s going up on your wall.', on: 'The clipping\'s on your wall.' },
  { name: 'Best in the city', prize: '', art: FI('<ellipse cx="12" cy="6" rx="7.500" ry="2.800" fill="#f0a468" stroke="#8a4420" stroke-width="1.200"/><path d="M4.500 6v2c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6" fill="#c8693a" stroke="#8a4420" stroke-width="1.200"/><path d="M8 11l-2.500 10M16 11l2.500 10M12 11v9M6.500 17h11" stroke="#c8693a" stroke-width="2" stroke-linecap="round"/>'),
    head: '{n} is the best in the city!', body: 'People are crossing town for it.', up: ' The plaque\'s going up on your wall.', on: 'The plaque\'s on your wall.' },
  { name: 'State pick', prize: '', art: FI('<path d="M8 13l-3 9 4-1.500L11 24l1-8zM16 13l3 9-4-1.500L13 24l-1-8z" fill="#2f5fa8"/><circle cx="12" cy="9" r="8" fill="#3f7fd0" stroke="#24457a" stroke-width="1.200"/><circle cx="12" cy="9" r="5.300" fill="#f6ecd2"/><path d="M10.500 13.500L11.400 5h1.200l.9 8.500z" fill="#5a5148"/>'),
    head: '{n} is a state pick!', body: 'Folks are driving in with a map.', up: ' The ribbon\'s going up on your plaque.', on: 'The ribbon\'s on your plaque.' },
  { name: 'Nationally recognized', prize: 'the brass lantern', art: FI('<path d="M9 4.500a3 3 0 0 1 6 0" fill="none" stroke="#b07a1e" stroke-width="1.500"/><path d="M7 7.500l2-3h6l2 3z" fill="#e8b23c" stroke="#8a5f16" stroke-width="1"/><path d="M7.500 7.500h9v10.500h-9z" fill="#ffdf8a" stroke="#b07a1e" stroke-width="1.400"/><path d="M12 9.500c2.300 2.600 2.600 4 1.800 5.500a2.200 2.200 0 0 1-3.600 0c-.8-1.500-.5-2.900 1.800-5.500z" fill="#ff8a2a"/><path d="M6 18h12v2.500H6z" fill="#e8b23c" stroke="#8a5f16" stroke-width="1"/>'),
    head: '{n} wins the brass lantern!', body: 'One drink in the whole country, and it came out of your pub! The lantern\'s going up on your wall, and it never goes out.' },
];
export const critic = (i) => CRITICS[R.CRITICS[i][0]];
const band = (n) => (n <= 4 ? 0 : n <= 7 ? 1 : 2);

const CSS = String.raw`
#deco .og{display:flex;flex-direction:column;gap:12px;padding:4px 2px 10px;font-size:15px;line-height:1.4;color:inherit}
.og *{box-sizing:border-box}.og h4{margin:6px 0 0!important}.og p{margin:0}
.og .box{border:1.5px solid color-mix(in srgb,currentColor 34%,transparent);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:11px}
.og .row{display:flex;align-items:center;gap:12px}.og .row>span{flex:1;min-width:0}.og b.t{display:block;font:900 20px/1.15 Fraunces,Georgia,serif}
.og button{font:800 15px/1.25 Figtree,system-ui,sans-serif;color:inherit;text-align:left;border:1.5px solid color-mix(in srgb,currentColor 40%,transparent);background:color-mix(in srgb,currentColor 6%,transparent);border-radius:12px;min-height:48px;padding:9px 13px;cursor:pointer}
.og button small{display:block;font-weight:600;font-size:14px;opacity:.88;margin-top:1px}.og button:active{scale:.98}.og button[aria-disabled]{opacity:.55;cursor:default}
.og button.go{background:linear-gradient(180deg,#ffd27a,#f0a030);color:#2a1408;border:0;text-align:center;font-weight:900;font-size:17px;min-height:52px;border-radius:999px;box-shadow:0 3px 0 #a5661a,0 6px 14px rgba(0,0,0,.35)}
.og button.go[aria-disabled]{background:#8a7560;color:#fff3df;box-shadow:none;opacity:1}
/* THE NEXT THING, first and biggest */
.og .nx{border:0;background:linear-gradient(180deg,color-mix(in srgb,#ffc45e 20%,transparent),color-mix(in srgb,#ffc45e 9%,transparent));box-shadow:inset 0 0 0 2px #e0962a}.og .eb{display:block;font-weight:900;font-size:15px;color:color-mix(in srgb,#b8640a 75%,currentColor)}#deco.mck .og .eb{color:#ffcf7a}
.og .nx b.t{font-size:23px}.og .nx p{font-size:16px}
.og .bk .ic,.og .still .ic{flex:none;width:52px;height:52px;display:grid;place-items:center}.og .bk .ic svg,.og .still .ic svg{width:46px;height:46px}.og .still{border-style:dashed}
.og .say{min-height:22px;font-weight:800}.og .say.run{color:color-mix(in srgb,#b8640a 80%,currentColor)}#deco.mck .og .say.run{color:#ffcf7a}
.og .soon{list-style:none;margin:0;padding:0;display:grid;gap:2px}.og .soon li{display:flex;align-items:center;gap:12px;min-height:50px;font-weight:800}.og .soon svg{flex:none;width:34px;height:34px}.og .soon small{display:block;font-weight:600;font-size:14px;opacity:.9}
@media (min-width:1100px) and (min-height:700px){.og .soon small,.og .eb{font-size:16px}}
.og button.on{border-color:#e0962a;box-shadow:inset 0 0 0 1.5px #e0962a}.og .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.og .link{text-align:center}
.og .jar{flex:none;width:56px;height:74px}
.stats{display:grid;gap:7px}.stats div{display:grid;grid-template-columns:22px 56px 1fr 38px;align-items:center;gap:8px;font-weight:800}.stats svg{width:22px;height:22px}.stats u{height:11px;border-radius:6px;background:color-mix(in srgb,currentColor 16%,transparent);overflow:hidden}.stats u s{display:block;height:100%;border-radius:6px;background:var(--c);transition:width .5s}.stats em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
#deco.mcd .stats svg,.og .ic svg{stroke-width:2.2}
.og input{width:100%;min-height:50px;border-radius:12px;border:1.5px solid color-mix(in srgb,currentColor 50%,transparent);background:rgba(255,255,255,.92);color:#2a1608;font:900 20px Fraunces,Georgia,serif;padding:8px 13px}
.og .no{color:#c22a18;font-weight:800}#deco.mck .og .no{color:#ff9d8a}
.og .names{display:flex;flex-wrap:wrap;gap:8px}.og .names button{min-height:44px;padding:8px 12px}
@media (min-width:1100px) and (min-height:700px){.stats em,.stats div,.og button small{font-size:16px}#deco .og{font-size:16px}}
/* THE FOUR CARDS on the night card. They turn one by one */
#resCards h4{margin:14px 0 8px}#resCards .four{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}
#resCards button{position:relative;display:block;width:100%;min-height:172px;border:0;background:none;padding:0;color:#2a1608;perspective:700px;cursor:pointer;font-family:Figtree,system-ui,sans-serif}
#resCards .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,.8,.3,1);transform:rotateY(180deg)}#resCards .up .in{transform:none}
#resCards .f,#resCards .k{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:13px;box-shadow:0 3px 9px rgba(0,0,0,.4)}
#resCards .k{transform:rotateY(180deg);background:repeating-linear-gradient(45deg,#7a2430 0 9px,#8c2f3b 9px 18px);box-shadow:inset 0 0 0 4px #f3e3c8,0 3px 9px rgba(0,0,0,.4)}
#resCards .f{background:linear-gradient(180deg,#fbf2dd,#efe0c0);padding:9px 10px;display:flex;flex-direction:column;gap:5px;text-align:left;overflow:auto}
#resCards .h{display:flex;gap:7px;align-items:center}#resCards .h svg{width:40px;height:40px;flex:none}#resCards .h span{flex:1;min-width:0;font-weight:900;font-size:14px;line-height:1.12}#resCards .h small{display:block;font:italic 400 13px/1.15 Georgia,serif}#resCards .h em{font:900 32px/1 Fraunces,Georgia,serif;color:#8c2414;font-style:normal}
#resCards .q{font:italic 400 15px/1.28 Georgia,serif}#resCards .y{font-weight:700;font-size:14px;line-height:1.25}
#resCards .sum{margin:10px 2px 0;font-weight:800;font-size:16px;text-align:center;line-height:1.35;color:#fff3df}#resCards .sum small{display:block;font-weight:600;font-size:14px;opacity:.9;margin-top:2px}
@media (min-width:900px){#resCards .h span{font-size:16px}#resCards .h small,#resCards .y,#resCards .sum small{font-size:15px}#resCards .q{font-size:16px}#resCards .sum{font-size:18px}#resCards button{min-height:190px}}
@media (prefers-reduced-motion:reduce){#resCards .in{transform:none!important;transition:none}.stats u s{transition:none!important}}
/* THE LADDER on its page, and the card for a rung on the night card */
.og .rungs{display:flex;gap:6px;align-items:center}.og .rungs i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,currentColor 9%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 28%,transparent)}.og .rungs svg{width:27px;height:27px;opacity:.28;filter:grayscale(1)}
.og .rungs i.got{background:#fff3d4;box-shadow:inset 0 0 0 2px #e0962a,0 2px 5px rgba(0,0,0,.25)}.og .rungs i.got svg{opacity:1;filter:none}.og .rungs u{flex:1;height:3px;border-radius:2px;max-width:34px;background:color-mix(in srgb,currentColor 24%,transparent)}.og .rungs u.got{background:#e0962a}
.og .want{list-style:none;margin:0;padding:0;display:grid;gap:5px}.og .want li{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:baseline;font-weight:700}.og .want li::before{content:"○";font-weight:900;text-align:center}.og .want li.ok::before{content:"✓";color:#2c9a50}#deco.mck .og .want li.ok::before{color:#7fe0a0}.og .want em{font-style:normal;font-weight:600;opacity:.88;text-align:right}
.og .bk{display:flex;align-items:center;gap:13px;min-height:72px}.og .bk svg{flex:none;width:52px;height:52px}.og .bk span{flex:1;min-width:0}.og .bk b{display:block;font:900 20px/1.15 Fraunces,Georgia,serif}
#resCards .wg{display:flex;align-items:center;gap:13px;margin:12px 0 0;padding:13px 14px;border-radius:16px;color:#2a1608;background:linear-gradient(180deg,#fdf3da,#f0dcb0);box-shadow:inset 0 0 0 2px #d9a24a,0 3px 10px rgba(0,0,0,.4)}
#resCards .wg svg{flex:none;width:52px;height:52px}#resCards .wg small{display:block;font:800 14px/1.2 Figtree,system-ui,sans-serif;color:#8a4a12}#resCards .wg b{display:block;font:900 20px/1.15 Fraunces,Georgia,serif;margin:2px 0 4px;text-wrap:balance}#resCards .wg p{margin:0;color:#3a2412;font:600 15px/1.32 Figtree,system-ui,sans-serif}
#resCards .wg.top{flex-direction:column;text-align:center;padding:20px 18px 18px;color:#fff3df;background:radial-gradient(circle at 50% 24%,#8a5414 0,#4a2a10 46%,#2a170c 100%);box-shadow:inset 0 0 0 3px #ffcf6a,0 0 34px rgba(255,170,60,.5)}
#resCards .wg.top svg{width:104px;height:104px;filter:drop-shadow(0 0 16px #ffb040)}#resCards .wg.top small{color:#ffd98f;font-size:16px}#resCards .wg.top b{font-size:28px;color:#ffe9b8}#resCards .wg.top p{font-size:16px;color:#ffeccb}#resCards .wg span{white-space:nowrap}
@media (max-height:520px){#resCards .wg.top{flex-direction:row;text-align:left;padding:14px 16px}#resCards .wg.top svg{width:66px;height:66px}#resCards .wg.top b{font-size:22px}}
@media (min-width:900px){#resCards .wg small{font-size:16px}#resCards .wg b{font-size:23px}#resCards .wg p{font-size:17px}#resCards .wg.top b{font-size:34px}}
/* a token hopping to the jar */
.tok{position:fixed;z-index:5;pointer-events:none;display:flex;align-items:center;gap:3px;font:900 16px Figtree,system-ui,sans-serif;color:#1c100a;background:var(--c);border-radius:999px;padding:3px 9px 3px 5px;box-shadow:0 2px 7px rgba(0,0,0,.5),inset 0 0 0 1.5px rgba(255,255,255,.5);white-space:nowrap}.tok svg{width:20px;height:20px}
#decoTabs button.due::after{content:"";position:absolute;top:5px;right:calc(50% - 22px);width:11px;height:11px;border-radius:50%;background:#ff7a4a;box-shadow:0 0 0 2px #2a170c}
#decoTabs button{position:relative}
`;

export function createLabpage(lent) {
  const { $, CONFIG, money, drinkArt, renderer, sound, tint, over } = lent, O = CONFIG.originals;
  /* five of the mix-ins come out of the same gun. A drop of its own color tells them apart in a small tile */
  const DROP = { cola: '#8a4a22', soda: '#bfe6ff', tonic: '#ffe66a', gingerale: '#f0b04a', gingerbeer: '#e07a2a' }, ingArt = (C, id) => { const a = lent.ingArt(C, id); return DROP[id] ? a.replace('</svg>', '<path d="M18 11.500c2.600 3.200 4 5 4 6.700a4 4 0 0 1-8 0c0-1.700 1.400-3.500 4-6.700z" fill="' + DROP[id] + '" stroke="#1a110e" stroke-width="1"/></svg>') : a; };
  late('./lantern.js?v=24');   // here before a win can need it
  /* THE DRAWN SCENES (making.js) go in here: the making watched, the tasting, the cards. Until it is set everything has a plain way of its own */
  let show = null; late('./making.js?v=1').then((M) => { show = M.createMaking(lent, { part: (k, i) => k === 'flavors' ? [WAY[i] + ' flavor', WAY_ART[i]] : k === 'glasses' ? GLASS[i] : k === 'garnish' && TRIM[i] ? [TRIM[i][0], trimArt(i)] : null, drink: inWorks }); });   // the making of it, watched
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const el = document.createElement('div'); el.className = 'og';
  const S = () => lent.S, L = () => S().lab || { n: 0, d: [] }, esc = (t) => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const nm = (id) => CONFIG.ingredients[id].name, low = (id) => nm(id).toLowerCase(), an = lent.an;
  const lines = Object.keys(CONFIG.menu.lines).filter(l => /shaker|rail/.test(CONFIG.menu.lines[l])), LINE = { mix0: 'Rail 1', mix1: 'Rail 2', ck0: 'Cocktail 1', ck1: 'Cocktail 2' };
  const firstOf = (p) => p.o && L().d.find(d => d.id === p.o), calling = (p) => { const d = firstOf(p); return d ? 'No. 2 of ' + d.nm : 'The ' + WAY[p.t].toLowerCase() + ' ' + low(p.b) + ' one'; };
  const known = (p) => p && p.k === 'c' && WAY[p.t] && CONFIG.ingredients[p.b] && R.SPIRITS[p.b] && Array.isArray(p.i) && p.i.every(i => R.PARTNERS[i]) && Array.isArray(p.x);
  /* HOW MUCH WORK IS LEFT, in plain words */
  const progress = (p) => { const n = R.nightsOf(CONFIG, p) - p.n; return n <= 0 ? 'Ready to name!' : n === 1 ? 'One more session.' : (n === 2 ? 'Two' : n === 3 ? 'Three' : n) + (p.n ? ' more' : '') + ' sessions' + (p.n ? '.' : ' to go.'); };
  /* one line about it, for the room and the menu */
  const line = () => { const p = L().p; return !p ? '' : !known(p) ? 'Something new is in the works.' : calling(p) + '. ' + progress(p); }, both = ['p', 'q'];
  /* before you open, the night all this waits for is tonight */
  const open_ = () => S().phase === 'open', next = () => (open_() ? 'tonight' : 'tomorrow'), nextNo = () => S().no + (open_() ? 0 : 1);
  const can = () => (S().rules > 8 ? S().no >= O.from : !!(S().built.mixers || S().built.cocktails));
  const waits = () => shopNow(S()) && both.some(q => L()[q] && (R.asking(S(), CONFIG, q) > 0 || R.ready(S(), CONFIG, q) || !R.craftNot(S(), CONFIG, q)));
  /* one a night number, so the next is always the coming morning's */
  const morning = () => (open_() ? 'tomorrow morning' : 'in the morning');
  const room = () => !L().p || !L().q && R.benches(S(), CONFIG) > 1;

  /* ---------------------------------------------------------------- the page */
  const FLASK = SV('<path d="M9.500 3h5M10 3v6L5 18.500A1.700 1.700 0 0 0 6.500 21h11a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 14.500h9"/><circle cx="11" cy="17.500" r=".8"/><circle cx="14" cy="16.500" r=".6"/>', 1.6);
  let view = 'home', typed = null, typedOf = '', sugg = 0, refused = '', lineSel = null, sure = false, due = 0;
  /* what is half typed belongs to the box it was typed in: naming one drink never fills in the next */
  const kept = (of) => (typedOf === of ? typed : null);
  const later = (ms = 160) => { clearTimeout(due); due = setTimeout(() => lent.render(), ms); };
  const send = (...c) => { command(lent.S, ...c); later(); };
  const jar = (col, k) => '<svg class="jar" viewBox="0 0 56 74" aria-hidden="true"><path d="M10 12h36v50a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="rgba(210,230,240,.2)" stroke="currentColor" stroke-width="2"/><path d="M12.500 ' + (67 - 50 * k) + 'h31V62a6 6 0 0 1-6 6h-19a6 6 0 0 1-6-6z" fill="' + col + '"/><rect x="8" y="4" width="40" height="9" rx="3" fill="#c99a5a" stroke="currentColor" stroke-width="1.500"/></svg>';
  const wide = (v) => Math.round(Math.min(100, 103 * v / (v + 50))) + '%';
  const stats = (x) => '<div class="stats">' + R.STATS.map((k, i) => '<div style="--c:' + STAT[k][1] + '">' + STAT[k][2] + '<span>' + STAT[k][0] + '</span><u><s style="width:' + wide(x[i]) + '"></s></u><em>' + x[i] + '</em></div>').join('') + '</div>';
  const recipeLine = (i) => i.map(([id, n]) => nm(id) + ' ' + n).join(', ');
  const called = (d) => { const r = R.rateOf(CONFIG, d, nextNo()); return r > 0.055 ? 'Famous' : r > 0.029 ? 'Popular' : r > 0.012 ? 'Known' : 'Quiet'; };
  /* the words of question `k` on a drink: [head, line, [[answer, label, what it does]]]. The session asks it too */
  function asked(k, p = L().p) {
    const four = R.recipeOf(p).length === 4;
    return k === 1 ? ['First taste', 'You try a spoonful. What does it need?', [['push', 'Push the kick', 'More Kick, a little less Taste. One more part of ' + low(p.b) + '.'], ['smooth', 'Smooth it out', 'More Taste, less Kick. One more part of its biggest mix-in.'], ['leave', 'Leave it', 'It\'s good as it is.']]]
      : ['Last touch', 'Nearly there. How does it end?', [['dress', 'Dress it up', 'Much more Looks.'], ['odd', 'Try something odd', 'Much more Twist, a little less Taste.'], ['simple', 'Keep it simple', 'A little more Taste.' + (four ? ' The smallest pour goes.' : '')]]];
  }
  /* what a session needs to know of the drink it is on */
  const inWorks = (id) => { const p = both.map(q => L()[q]).find(p => p && p.id === id); return !p ? {} : { ink: known(p) ? renderer.ink(tint(R.recipeOf(p))) : null, ask: (k) => asked(k, p), advise: (k, a) => { command(lent.S, 'advise', k, a); later(); return lent.S.lw; } }; };
  function question(k, p) {
    const Q = asked(k, p);
    return '<div class="box nx" data-q="' + k + '"><small class="eb">Your crew wants a word</small><b class="t">' + Q[0] + '</b><p>' + calling(p) + '. ' + Q[1] + '</p>' + Q[2].map(([id, t, s]) => '<button data-advise="' + k + ':' + id + '">' + t + '<small>' + s + '</small></button>').join('') + '<p>You can skip this one. It\'ll stay as it is.</p></div>';
  }

  /* ---------------------------------------------------------------- A SESSION. This is the one place one starts, and `then` is what comes after it.
   * `show.session(null, then)` is the drawn one. With no scene here it plays on the page: the points come in one by one, and a tap has them all */
  let run = null, ran = null;
  function work(q) {
    if (run || R.craftNot(S(), CONFIG, q)) return; const was = S().lw; command(lent.S, 'craft', ...(q === 'q' ? ['q'] : []));
    let n = 0; const got = () => { const w = S().lw; if (w && w !== was) watch(0); else if (n++ < 60) setTimeout(got, 40); }; got();
  }
  const then = () => { later(0); setTimeout(() => { if (view === 'home' && S().lw && S().lw.ask) see('.nx'); }, 60); };
  /* on a short screen: the work, or the question it stopped at, comes up to the top of the page */
  const see = (q) => { const c = el.querySelector(q), b = el.parentElement; if (c && b) b.scrollTo({ top: b.scrollTop + c.getBoundingClientRect().top - b.getBoundingClientRect().top - 12, behavior: lent.calm() ? 'auto' : 'smooth' }); };
  function watch(from) {
    const w = S().lw; ran = w.id; if (show && show.session && show.session({ at: from }, then)) return;
    const x = R.STATS.map(k => w.from[k]); if (w.pours) x[R.STATS.indexOf(w.aim)] += w.pours; for (const b of w.beats.slice(0, from)) x[R.STATS.indexOf(b.stat)] += b.v;
    run = { id: w.id, x, i: from, w, due: 0, say: w.pours && !from ? 'Your perfect pours go in first. +' + w.pours : 'Everybody round.' }; sound.clink(); render(); see('[data-work="' + w.id + '"]'); if (lent.calm()) { finish(); return; } run.due = setTimeout(beat, 420);
  }
  const who = (k) => (k === 'you' ? 'You' : S().crew[k] && S().crew[k].name ? S().crew[k].name.split(' ')[0] : 'Your ' + (CONFIG.hires[k] ? CONFIG.hires[k].name.toLowerCase() : 'crew'));
  function beat() {
    if (!run) return; const b = run.w.beats[run.i]; if (!b) { finish(); return; } run.i++; run.x[R.STATS.indexOf(b.stat)] += b.v;
    run.say = b.run ? 'Inspired! ' + who(b.who) + ': +' + b.v + ' ' + STAT[b.stat][0] : b.hush ? who(b.who) + ' nearly had it. +' + b.v + ' ' + STAT[b.stat][0] : who(b.who) + ': +' + b.v + ' ' + STAT[b.stat][0];
    if (b.run) sound.cheer(); else sound.tick(); patch(); run.due = setTimeout(beat, b.run ? 760 : 250);
  }
  function patch() { const c = el.querySelector('[data-work="' + run.id + '"]'); if (!c) return; const s = c.querySelectorAll('.stats s'), m = c.querySelectorAll('.stats em'); run.x.forEach((v, i) => { s[i].style.width = wide(v); m[i].textContent = v; }); c.querySelector('.say').textContent = run.say; }
  function finish() { if (!run) return; clearTimeout(run.due); const w = run.w; run = null; ran = w.id; if (w.last) sound.goal(); then(); }
  const houses = () => { const H = S().layout.house || {}; return Object.keys(H).filter(l => L().d.some(d => d.id === H[l]) && lineOpen(CONFIG, S().built, l)).slice(0, O.menu); };
  /* how many it can sell at once, and when that grows */
  const cap = () => R.capOf(S(), CONFIG), many = (n) => (n === 1 ? 'one' : n) + ' of your own drinks';
  const capSays = () => { const n = cap(), k = O.menuBy.findIndex((m, i) => i >= S().chapter && Math.min(m, O.menu) > n); return 'You can sell ' + many(n) + ' at a time' + (k < 0 ? '.' : ' until Chapter ' + (k + 1) + '.'); };
  /* WHERE IT STANDS: the four medals, and what the next one asks, from the very numbers the rules ask */
  const ladder = (k) => '<div class="rungs" role="img" aria-label="' + (k ? RUNGS[k].name + '. Award ' + k + ' of 4' : 'No awards yet') + '">' + [1, 2, 3, 4].map(i => (i > 1 ? '<u class="' + (i <= k ? 'got' : '') + '"></u>' : '') + '<i class="' + (i <= k ? 'got' : '') + '">' + RUNGS[i].art + '</i>').join('') + '</div>';
  const ASK = {
    score: (h, n) => [n + ' of 40 from the critics', h ? 'Got ' + h : 'Not in yet'], sold: (h, n) => [n + ' sold', h + ' so far'], pf: (h, n) => [n + ' perfect pours by you', h + ' so far'], on: (h, n) => [n + ' nights on the menu', h + ' so far'],
    low: (h, n) => ['No critic under ' + n, h ? 'Lowest was ' + h : 'Not in yet'], new: (h, n, d) => ['Your first ' + low(d.b) + ' winner', h ? 'Yes' : nm(d.b) + ' won already'],
  };
  function stands(d) {
    const k = R.rungOf(d); if (k === 4) return ladder(4) + '<p>It won on night ' + d.fa + '. The lantern\'s on your wall for good.</p>';
    const T = R.totalOf(d), asks = R.asksOf(CONFIG, L(), d, k + 1), n = O.fame.rungs[k][5], ok = asks.every(a => a[1] >= a[2]), when = R.listOn(CONFIG, k + 1, nextNo()), stuck = T && asks.some(a => /score|low|new/.test(a[0]) && a[1] < a[2]);
    const off = !houses().some(h => S().layout.house[h] === d.id);
    return ladder(k) + (k ? '<p>' + RUNGS[k].on + '</p>' : '') + '<b class="t">' + (k ? 'Next up: ' : 'First up: ') + RUNGS[k + 1].name + '</b>' + (RUNGS[k + 1].prize ? '<p>It wins ' + RUNGS[k + 1].prize + '.</p>' : '') + '<ul class="want">' + asks.map(([w, h, q]) => { const [a, b] = ASK[w](h, q, d); return '<li class="' + (h >= q ? 'ok' : '') + '"><span>' + a + '</span><em>' + b + '</em></li>'; }).join('') + '</ul>'
      + (off && T && !stuck ? '<p>Only a drink on the menu that night can win.</p>' : stuck ? '<p>' + (asks.some(a => a[0] === 'new' && !a[1]) ? 'Each spirit can win once. Try a different one.' : 'Critics only score a drink once. Make a better one to go further.') + '</p>' : n > 1 ? '<p>' + (ok ? 'It\'s got everything! ' : '') + 'One drink gets picked every ' + n + ' nights. The next pick is night ' + when + '.</p>' : ok && !d.on ? '' : ok ? '<p>It should get there ' + (open_() ? 'tonight' : 'tomorrow night') + '.</p>' : '');
  }
  function launchBox(p, slot) {
    const i = R.recipeOf(p), ids = i.slice(1).map(q => q[0]), one = firstOf(p), three = [0, 1, 2].map(k => NAMES[p.t][(sugg * 3 + k + p.id.slice(1) * 3) % NAMES[p.t].length]).map((n, k) => (one && !k && !sugg ? R.followName(CONFIG, one.nm) : n)), M = menuOf(CONFIG, S().layout), not = (l) => R.lineNot(S(), CONFIG, ids, p.g, l);
    const open = lines.filter(l => not(l) !== 'closed'); if (!lineSel || not(lineSel)) lineSel = open.filter(l => !not(l)).sort((a, b) => (CONFIG.menu.lines[a] === 'rail') - (CONFIG.menu.lines[b] === 'rail') || (houses().includes(b) - houses().includes(a)) || (b > a ? 1 : -1))[0] || null;
    const why = { rail: 'The rail takes two mix-ins at most, in a tall glass, a rocks glass or a mug.', full: capSays() + ' Swap one out instead.' };
    const full = S().rules < 8 && L().d.length >= R.KEEP;   // a night begun before the book was for good
    return '<div class="box nx" data-slot="' + slot + '"><small class="eb">It\'s finished!</small><b class="t">Name your drink</b><p>' + calling(p) + '. ' + recipeLine(i) + '.</p><input id="ogName" data-of="' + p.id + '" aria-label="Drink name" autocomplete="off" maxlength="' + CONFIG.prices.nameMax + '" placeholder="' + esc(three[0]) + '" value="' + esc(kept(p.id) || '') + '"><p class="no" role="alert"' + (refused ? '' : ' hidden') + '>' + refused + '</p>'
      + '<div class="names">' + three.map(n => '<button data-name="' + esc(n) + '">' + esc(n) + '</button>').join('') + '<button data-more>More names</button></div>'
      + '<b class="t">Pick its spot</b>' + open.filter(l => not(l) !== 'rail').sort((a, b) => !!not(a) - !!not(b)).map(l => { const w = not(l), pr = R.PRICES[0][CONFIG.menu.lines[l] === 'rail' ? 2 : 1]; return '<button data-line="' + l + '" class="' + (l === lineSel ? 'on' : '') + '" aria-pressed="' + (l === lineSel) + '"' + (w ? ' aria-disabled="true"' : '') + '>' + LINE[l] + ' · ' + money(pr) + '<small>' + (w ? why[w] || '' : 'Replaces ' + CONFIG.drinks[M[l]].name + '.' + (CONFIG.drinks[M[l]].own ? ' It stays in your recipe book.' : '')) + '</small></button>'; }).join('')
      + (open.some(l => not(l) === 'rail') ? '<p>' + why.rail + '</p>' : '') + (full ? '<p>You can keep ' + R.KEEP + ' drinks tonight. Your lowest score gets dropped.</p>' : '') + '<button class="go" data-launch>Put it on the menu</button><p>Four critics try it ' + next() + '.</p></div>';
  }
  /* ---------------------------------------------------------------- THE NEXT THING TO DO. There is always one, and it is the only amber button on the page */
  function nextUp() {
    const s = S(), l = L(), P = both.filter(q => l[q] && known(l[q])); let q;
    if ((q = P.find(q => R.asking(s, CONFIG, q)))) return ['ask', q]; if ((q = P.find(q => R.ready(s, CONFIG, q)))) return ['name', q]; if ((q = P.find(q => !R.craftNot(s, CONFIG, q)))) return ['work', q];
    if (!can()) return ['early']; if (room() && R.costFor(s, CONFIG) <= cashNow(s)) return ['make']; if (canMix()) return ['mix']; if (R.unnamed(s)) return ['critics']; return [l.p ? 'rest' : 'cash'];
  }
  const canMix = () => S().rules > 8 && S().no >= O.from && !(S().lab && S().lab.tm === S().no) && shopNow(S());
  const box = (eb, t, p, btn = '') => '<div class="box nx"><small class="eb">' + eb + '</small><b class="t">' + t + '</b>' + (p ? '<p>' + p + '</p>' : '') + btn + '</div>';
  /* one in the works: what it is, how much is left, its four meters */
  function bench(q, hero) {
    const p = L()[q]; if (!known(p)) return '<div class="box"><b class="t">Something new is in the works</b><p>Refresh the page to see it.</p></div>';
    const i = R.recipeOf(p), on = run && run.id === p.id, no = R.craftNot(S(), CONFIG, q), rdy = R.ready(S(), CONFIG, q), all = R.nightsOf(CONFIG, p);
    return '<div class="box' + (hero ? ' nx' : '') + '" data-work="' + p.id + '">' + (hero ? '<small class="eb">Next up</small>' : '') + '<div class="row">' + jar(tint(i), Math.max(0.05, Math.min(1, p.n / all))) + '<span><b class="t">' + esc(calling(p)) + '</b>' + progress(p) + '<br>' + recipeLine(i) + '.</span></div>' + stats(on ? run.x : p.x)
      + (on ? '<p class="say run" role="status">' + run.say + '</p><button class="link" data-hurry>Skip to the end</button>' : (hero ? '<button class="go" data-craft="' + q + '">Work on it now</button>' : no === 'done' && !rdy ? '<p class="say">Done for ' + (open_() ? 'today' : 'tonight') + '. The next session\'s ' + morning() + '.</p>' : '')
        + (rdy ? '' : '<button class="link" data-scrap="' + q + '">' + (sure === q ? 'Yes, scrap it' : 'Scrap it') + '<small>' + (!p.paid ? 'It cost you nothing.' : p.n ? 'You won\'t get your money back.' : 'You get ' + money(Math.floor(p.paid / 2)) + ' back.') + '</small></button>')) + '</div>';
  }
  const mixWord = { classic: 'You found one!', hunch: 'Odd. But there\'s something in it.', great: 'Great together.', good: 'Good together.', fine: 'It was fine.', odd: 'They clashed.' };
  function home() {
    const s = S(), l = L(), out = [], [k, q] = nextUp(), cost = R.costFor(s, CONFIG), short = cost - cashNow(s), nine = s.rules > 8;
    /* the newest, before the critics have been: its name can change once more */
    const fresh = R.unnamed(s), isNew = fresh && CONFIG.drinks[fresh.id], shown = run && both.find(q => l[q] && l[q].id === run.id), hero = shown ? 0 : k === 'work' ? q : 0;
    /* the one just worked on stays where it was, first on the page */
    const top = !shown && !/ask|name|work/.test(k) && both.find(q => l[q] && l[q].id === ran); if (top) out.push(bench(top));
    if (shown) out.push(bench(shown)); else if (k === 'ask') out.push(question(R.asking(s, CONFIG, q), l[q])); else if (k === 'name') out.push(launchBox(l[q], q)); else if (hero) out.push(bench(q, 1));
    else if (k === 'early') out.push(box('Coming up', 'Create your own drink', 'You can make one from night ' + O.from + '. It\'s free the first time.'));
    else if (k === 'make') out.push(box('Next up', l.d.length || l.p ? 'Make another drink' : 'Create your own drink', cost ? 'Pick a spirit, some mix-ins and a flavor.' : 'Pick a spirit, some mix-ins and a flavor. Your first one\'s free.', '<button class="go" data-make>Create a drink' + (cost ? ' · ' + money(cost) : '. It\'s free!') + '</button>'));
    else if (k === 'mix') out.push(box('Next up', 'Try a test mix', 'One free try. Find out what goes with what.', '<button class="go" data-mix>Test mix</button>'));
    else if (k === 'critics') out.push(box('Next up', 'The critics are coming', 'They try ' + esc(fresh.nm) + ' ' + next() + '. Pour their glasses well.'));
    else if (k === 'rest') { if (!top) out.push(box('All done for now', 'It needs to rest', 'The next session\'s ' + morning() + '.')); }
    else out.push(box('Next up', 'Earn your next drink', 'You\'re ' + money(short) + ' short. ' + (open_() ? 'Tonight' : 'Tomorrow') + '\'s a good night for it.'));
    for (const b of both) if (l[b] && b !== shown && b !== top && b !== hero && !(k === 'name' && b === q && !shown)) out.push(bench(b));
    if (can() && room() && k !== 'make' && !shown && (l.p || k !== 'cash')) out.push('<button class="bk still" data-make' + (short > 0 ? ' aria-disabled="true"' : '') + '><i class="ic">' + jar('#e8a23a', 0.34) + '</i><span><b>' + (l.p ? 'Start a second drink' : 'Create a drink') + '</b>' + (short > 0 ? 'You\'re ' + money(short) + ' short.' : (cost ? money(cost) + '. ' : 'It\'s free. ') + (l.p ? 'You\'ve got the hands for two.' : '')) + '</span></button>');
    if (isNew && k !== 'name') out.push('<div class="box"><b class="t">' + esc(fresh.nm) + ' is on the menu</b><p>The critics try it ' + next() + '. You can rename it once before then.</p><input id="ogName" data-of="r' + fresh.id + '" aria-label="Drink name" autocomplete="off" maxlength="' + CONFIG.prices.nameMax + '" value="' + esc(kept('r' + fresh.id) == null ? fresh.nm : kept('r' + fresh.id)) + '"><p class="no" role="alert"' + (refused ? '' : ' hidden') + '>' + refused + '</p><button data-rename>Rename it</button></div>');
    if (nine && can() && k !== 'mix') { const m = s.mixed; out.push(canMix() ? '<button class="bk" data-mix><i class="ic">' + FLASK + '</i><span><b>Test mix</b>One free try. Find out what goes with what.</span></button>' : '<div class="box still"><div class="row"><i class="ic">' + FLASK + '</i><span><b class="t">Test mix</b>' + (m ? mixOf(m.b, m.i) + '. ' + (m.word === 'classic' ? 'You found the ' + CONFIG.drinks[m.d].name + '!' : mixWord[m.word]) + '<br>' : '') + 'The next free one\'s ' + morning() + '.</span></div></div>'); }
    const cl = nine ? R.classicsOf(CONFIG) : [], has = (l.cl || []).filter(c => cl.includes(c)).length;
    out.push('<button class="bk" data-view="book">' + BOOK + '<span><b>Recipe book</b>' + (l.d.length ? l.d.length + (l.d.length === 1 ? ' drink. ' : ' drinks. ') : 'Every drink you finish goes in here. ') + (cl.length ? has + ' of ' + cl.length + ' classics found.' : '') + '</span></button>');
    const soon = nine && can() && MK ? R.nextOf(CONFIG, s) : []; if (soon.length) out.push('<h4>Nearly open</h4><ul class="soon">' + soon.map(x => '<li>' + MK.artOf(x) + '<span>' + nameOf(x) + '<small>' + MK.howTo(x) + '</small></span></li>').join('') + '</ul>');
    const H = houses().map(h => [h, l.d.find(o => o.id === s.layout.house[h])]).filter(([, d]) => d !== fresh);
    if (H.length) out.push('<h4>On the menu now</h4><p>' + capSays() + '</p>');
    for (const [h, d] of H) { const T = R.totalOf(d), k = R.rungOf(d); out.push('<div class="box" data-own="' + d.id + '"><div class="row"><i class="pic" style="width:44px;height:44px">' + drinkArt(CONFIG, d.id) + '</i><span><b class="t">' + esc(d.nm) + '</b>' + (k ? RUNGS[k].name + '<br>' : '') + LINE[h] + (T ? ' · ' + T + ' of 40 · ' + called(d) : '') + '<br>' + (d.sold | 0) + ' sold so far.</span></div>' + stands(d) + '<button class="link" data-page="' + d.id + '">See its page in the book</button></div>'); }
    return out.join('');
  }
  /* THE RECIPE BOOK (recipes.js): every drink the pub finished, for good. Asked for with the first look at this page, so it is here before it is tapped */
  let RB = null, rbComing = null;
  /* what the maker and the book both need of this page */
  const nameOf = (x) => (WAY[x.id] && x.kind === 'flavors' ? WAY[x.id] : x.kind === 'glasses' ? GLASS[x.id][0] : x.kind === 'garnish' ? TRIM[x.id][0] : x.kind === 'techniques' ? x.id[0].toUpperCase() + x.id.slice(1) : nm(x.id));
  const mixOf = (b, i) => listOf([nm(b), ...i.map(low)]);
  const mine = () => ({ ...lent, ingArt, mixOf, get S() { return lent.S; }, R, el, STAT, WAY, WAY_ART, GLASS, TRIM, CRITICS, RUNGS, LINE, lines, L, nm, low, esc, recipeLine, trimArt, nameOf, morning, room, get MK() { return MK; } });
  /* THE MAKER (maker.js): the close look, and the test mix. Asked for with the first look at this page too */
  let MK = null, mkComing = null, LORE = {}; const clue = (id) => (LORE[id] || {}).clue || '';
  const maker = () => (mkComing = mkComing || Promise.all([late('./maker.js?v=1'), late('./lore.js?v=1')]).then(([M, W]) => { LORE = W.CLASSICS; MK = M.createMaker(Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(mine()), clue: { value: clue }, found: { value: found }, made: { value: made }, free: { value: () => can() && room() } })); if (view === 'home' && el.parentElement) later(0); }));
  const make = (o, b) => (MK ? Promise.resolve() : b ? lent.wait(b, maker()) : maker()).then(() => { view = 'home'; MK.open(o); });
  /* paid for: back to the page, and straight to work on it */
  function made() { const n = L().n; view = 'home'; let k = 0; const go = () => { const q = both.find(q => L()[q] && !L()[q].n && !R.craftNot(S(), CONFIG, q)); if (q && el.isConnected && el.getClientRects().length && !MK.making()) work(q); else if (k++ < 100 && !(L().n > n)) setTimeout(go, 60); }; setTimeout(go, 300); }
  /* A CLASSIC FOUND: the drawn card if it is here, or a plain one */
  function found(m, then) {
    const open = m.open || []; if (show && show.cards) { show.cards([{ kind: 'classic', id: m.d, line: (LORE[m.d] || {}).lore }, ...open.map(x => ({ kind: 'unlock', of: x.kind, id: x.id }))], then); return; }
    MK.card({ art: drinkArt(CONFIG, m.d), small: 'A classic, found', head: 'You found the ' + CONFIG.drinks[m.d].name + '!', line: (LORE[m.d] || {}).lore || '', got: open.length ? 'New: ' + listOf(open.map(x => nameOf(x).toLowerCase())) + '.' : '' }, then);
  }
  const listOf = (w) => (w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1]);
  const warm = () => (rbComing = rbComing || late('./recipes.js?v=15').then((M) => { RB = M.createRecipes(Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(mine()), stands: { value: stands }, houses: { value: houses }, cap: { value: cap }, capSays: { value: capSays }, next: { value: next }, lore: { value: (id) => LORE[id] || {} }, canMix: { value: canMix }, make: { value: make }, both: { value: both } })); }));
  function toBook(id, b) { const go = () => { view = 'book'; RB.open(id); render(); if (el.parentElement) el.parentElement.scrollTop = 0; }; if (RB) { go(); return Promise.resolve(); } return (b ? lent.wait(b, warm()) : warm()).then(go); }
  function render() {
    const f = el.querySelector('#ogName'), had = f && document.activeElement === f, at = had && f.selectionStart; if (f) { typed = f.value; typedOf = f.dataset.of; }
    warm(); maker(); const book = view === 'book' && !!RB; $('deco').classList.toggle('tall', book); el.innerHTML = book ? RB.html() : home();
    const q = el.querySelector('#ogName'); if (q && had) { q.focus({ preventScroll: true }); try { q.setSelectionRange(at, at); } catch (e) {} }
  }
  /* a name we will not put up says so in one line, before it is sent. The rules ask again */
  function nameSays(t, id) { const n = cleanName(t, CONFIG.prices.nameMax).trim(); return !n ? 'Give it a name first.' : !nameOk(t) ? 'You can\'t use that name. Try another.' : R.nameTaken(S(), CONFIG, n, id) ? 'There\'s already a drink called that.' : ''; }
  const refuse = (t) => { refused = t; render(); const f = el.querySelector('#ogName'); if (f) f.focus(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled')) return; const q = b.dataset;
    if ('scrap' in q) { if (sure !== q.scrap) { sure = q.scrap; render(); return; } sure = false; send('scrap', ...(q.scrap === 'q' ? ['q'] : [])); return; } sure = false;
    if (view === 'book' && RB && RB.tap(q, b)) return;
    if (q.view === 'book' || q.page) { toBook(q.page, b); return; }
    if (q.view) { view = q.view; render(); el.parentElement.scrollTop = 0; return; }
    if ('make' in q) { make({}, b); return; } if ('mix' in q) { make({ mix: 1 }, b); return; } if (q.follow) { make({ of: q.follow }, b); return; }
    if ('craft' in q) { work(q.craft); return; } if ('hurry' in q) { finish(); return; }
    if (q.advise) { const [k, a] = q.advise.split(':'); sound.tick(); const w = S().lw, at = w.beats.length; command(lent.S, 'advise', +k, a); let n = 0; const go = () => { if (!w.ask) watch(at); else if (n++ < 60) setTimeout(go, 40); }; go(); return; }
    if (q.name) { const f = el.querySelector('#ogName'); f.value = typed = q.name; refused = ''; render(); return; }
    if ('more' in q) { sugg++; render(); return; }
    if (q.line) { lineSel = q.line; render(); return; }
    if ('launch' in q || 'rename' in q) {
      const f = el.querySelector('#ogName'), fresh = 'rename' in q ? R.unnamed(S()) : null, t = f.value || (fresh ? '' : f.placeholder), no = nameSays(t, fresh && fresh.id); if (no) { refuse(no); return; } if (fresh && cleanName(t, CONFIG.prices.nameMax).trim() === fresh.nm) return;
      if (!fresh && !lineSel) return;
      f.blur(); typed = null; refused = ''; const at = b.closest('[data-slot]'); command(lent.S, 'launch', t.slice(0, 40), ...(fresh ? [] : [lineSel]), ...(at && at.dataset.slot === 'q' ? ['q'] : [])); lineSel = null; sugg = 0; sound.cheer(); setTimeout(() => { lent.named(); lent.render(); if (el.parentElement) el.parentElement.scrollTop = 0; }, 170);
    }
  });
  el.addEventListener('input', (e) => { if (e.target.id !== 'ogName') return; typed = e.target.value; typedOf = e.target.dataset.of; if (refused) { refused = ''; const p = el.querySelector('.no'); if (p) p.hidden = true; } });
  el.addEventListener('keydown', (e) => { if (e.target.id === 'ogName') { e.stopPropagation(); if (e.key === 'Enter') { const b = el.querySelector('[data-launch],[data-rename]'); if (b) b.click(); } } });
  el.addEventListener('pointerdown', (e) => { if (e.target.id === 'ogName') e.stopPropagation(); });

  /* asked every frame, before the room is drawn: the draft in the glass, and the jar in the room */
  function ui(dt, all) {
    const p = L().p, out = {}; if (MK) MK.ui(dt, out);
    if (known(p)) { const c = tint(R.recipeOf(p)); if (jarC !== c) { jarC = c; jarInk = renderer.ink(c); } out.jar = { ink: jarInk, fill: Math.max(0.12, Math.min(1, (p.n + (R.asking(S(), CONFIG) ? 0.5 : 0)) / R.nightsOf(CONFIG, p))) }; }
    /* THE NIGHT IT WINS: what hangs for it waits for the night card to go, then drops onto its hook. The lantern lights, and the room says it once */
    const won = L().d.find(d => R.rungOf(d) === 4 && d.fa === S().no);
    if (won || R.hangs(L(), S().no).includes(0)) { const k = S().seed + ':' + S().no; if (hungFor !== k && S().phase === 'after' && !(S().card && S().picked === null) && lent.clear()) { hungFor = k; if (won) { setTimeout(() => { sound.goal(); sound.cheer(); }, 1100); setTimeout(() => lent.banner('It\'s lit! And it stays lit.', 3200), 3400); } else setTimeout(() => sound.knock(2), 380); } /* the words after the light: they would cover it */ out.lamp = hungFor === k ? 1 : 0; }
    if (show && show.ui) show.ui(dt, Object.assign(all || {}, out)); return out;
  }
  let hungFor = null;
  let jarC = null, jarInk = null;

  /* ---------------------------------------------------------------- the night: a token hops to the jar */
  let flying = 0;
  function token(f, at) {
    const k = STAT[f.text], to = lent.jarAt(); if (!k || flying > 2 || !to) return; flying++;
    const t = document.createElement('i'); t.className = 'tok'; t.setAttribute('aria-hidden', 'true'); t.style.setProperty('--c', k[1]); t.innerHTML = k[2] + '+' + f.v + ' ' + k[0];
    const calm = lent.calm(), from = calm ? to : at, dx = to.x - from.x, dy = to.y - from.y; t.style.left = Math.round(from.x) + 'px'; t.style.top = Math.round(from.y) + 'px'; over.appendChild(t);
    const m = (x, y, s) => 'translate(calc(-50% + ' + x + 'px),calc(-50% + ' + y + 'px)) scale(' + s + ')';
    t.animate(calm ? [{ transform: m(0, -20, 1), opacity: 0 }, { transform: m(0, -20, 1), opacity: 1, offset: 0.2 }, { transform: m(0, -20, 1), opacity: 1, offset: 0.8 }, { transform: m(0, -20, 1), opacity: 0 }]
      : [{ transform: m(0, 0, 0.3), opacity: 0 }, { transform: m(0, -34, 1.1), opacity: 1, offset: 0.16 }, { transform: m(0, -30, 1), opacity: 1, offset: 0.5 }, { transform: m(dx * 0.6, Math.min(-50, dy * 0.6 - 46), 0.9), opacity: 1, offset: 0.78 }, { transform: m(dx, dy, 0.45), opacity: 1, offset: 0.97 }, { transform: m(dx, dy, 0.3), opacity: 0 }],
      { duration: calm ? 1300 : 1500, easing: 'ease-in-out' }).onfinish = () => { t.remove(); flying--; if (!calm) sound.tick(); };
  }
  const sip = (f) => SIPS[f.text][(f.id + S().no) % 3];

  /* ---------------------------------------------------------------- LAUNCH NIGHT on the night card: four cards, face down, that turn one at a time */
  /* what it brings, in the numbers it is played with */
  const gains = (k, d) => { const F = O.fame, i = d.l === 'rail' ? 1 : 0, by = d.w ? F.price[k][i] - F.price[k - 1][i] : 0, on = houses().map(h => L().d.find(o => o.id === S().layout.house[h])).filter(o => o.c), mine = R.callsOf(CONFIG, on.includes(d) ? on : [d], S().no + 1).find(c => c.id === d.id); return ' About ' + Math.round(mine.rate * 100) + ' in 100 orders will ask for it by name.' + (by ? ' The listed price goes up ' + money(by) + '.' : ''); };
  function cards(r) {
    const c = r.lab && r.lab.cards, d = c && L().d.find(o => o.id === c.id), up = (r.lab && r.lab.fame || []).map(u => [u.to, L().d.find(o => o.id === u.id)]).filter(u => u[1] && RUNGS[u[0]]).sort((a, b) => b[0] - a[0]); if (!d && !up.length) return null;
    const box = document.createElement('div'); box.id = 'resCards';
    /* WORD GETS AROUND: a card for each rung somebody climbed tonight, the biggest first */
    const told = up.length ? '<h4>Word gets around</h4>' + up.map(([k, o]) => { const G = RUNGS[k]; return '<div class="wg' + (k === 4 ? ' top' : '') + '" data-rung="' + k + '">' + G.art + '<div><small>' + G.name + (k === 4 ? '!' : '') + '</small><b>' + esc(G.head.replace('{n}', o.nm)).replace('brass lantern', '<span>brass lantern</span>') + '</b><p>' + G.body + (k < 4 && R.hangs(L(), S().no)[k - 1] === 0 && up.find(u => u[0] === k)[1] === o ? G.up : '') + gains(k, o) + '</p></div></div>'; }).join('') : '';
    if (!d) { box.innerHTML = told; return box; }
    const T = c.c.reduce((a, b) => a + b, 0), y = S().lc && S().lc.y || [[], [], [], []], st = S().lc && S().lc.st || [0, 0, 0, 0], first = L().d.filter(o => o.c).length === 1, row = R.rowOf(CONFIG, d), hype = R.rateOf(CONFIG, d, r.no + 1) > 0;
    const say = first && T < 26 ? 'Your first drink! People finished it. That\'s a start.' : T < 20 ? 'Not a hit. You\'ll know more next time.' : T < 26 ? 'Pretty good. People liked it.' : T < 31 ? 'That\'s a really good drink.' : T < 36 ? 'The critics love it!' : 'A masterpiece! They\'re speechless.';
    box.innerHTML = told + '<h4>The critics on ' + esc(d.nm) + '</h4><div class="four">' + c.c.map((n, i) => { const C = critic(i), care = R.CRITICS[i][1], best = [0, 1, 2, 3].sort((a, b) => care[b] - care[a])[0], reason = 'Cares most about ' + STAT[R.STATS[best]][0] + '. Yours was ' + (st[best] >= 7 ? 'strong' : st[best] >= 4.5 ? 'okay' : 'weak') + '. ' + y[i].map(k => WHY[k]).join(' ');
      return '<button data-c="' + i + '" aria-label="' + C.name + ', ' + C.paper + ': ' + n + ' of 10. ' + C.says[band(n)][(+d.id.slice(1) + i) % 3] + '"><span class="in"><span class="k"></span><span class="f"><span class="h"><svg viewBox="0 0 48 48" aria-hidden="true">' + C.art + '</svg><span>' + C.name + '<small>' + C.paper + '</small></span><em>' + n + '</em></span><span class="q">' + C.says[band(n)][(+d.id.slice(1) + i) % 3] + '</span><span class="y" hidden>' + reason + '</span></span></span></button>'; }).join('')
      + '</div><p class="sum">' + T + ' of 40. ' + say + '<small>The listed price is ' + money(row.price) + ' from tomorrow.' + (hype ? ' Some guests will ask for it by name.' : '') + ' Tap a card to see why.</small></p>' + (r.lab.open && r.lab.open.length ? '<p class="sum opened">New for your next drink: ' + listOf(r.lab.open.map(x => nameOf(x).toLowerCase())) + '.</p>' : '');
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !b.classList.contains('up')) return; const a = b.querySelector('.q'), w = b.querySelector('.y'); w.hidden = !w.hidden; a.hidden = !w.hidden; });
    return box;
  }
  /* a classic or a new thing that came of a test mix is told by the test mix, after the held breath: never by the room before it */
  const fx = (f) => (/^(classic|unlock)$/.test(f.k) && !!MK && MK.making()) || !!show && !!show.fx && show.fx(f);
  return { el, render, ui, warm, maker, fx, watch, inWorks, session: (then) => !!show && !!show.session && show.session(null, then), show: () => show, closing: (then) => !!show && !!show.closing && show.closing(then), book: toBook, token, sip, cards, line, waits, can, open: () => { view = 'home'; }, making: () => !!MK && MK.making(), up: () => !!MK && MK.up(),
    close() { if (run) { clearTimeout(run.due); run = null; } if (MK) MK.close(); typed = null; refused = ''; lineSel = null; sure = false; ran = null; view = 'home'; if (RB) RB.open(); },
    cap, capSays, fame: (id) => { const d = L().d.find(o => o.id === id); return d ? RUNGS[R.rungOf(d)] : null; },
    total: (id) => { const d = L().d.find(o => o.id === id); return d ? R.totalOf(d) : 0; }, houses, draft: () => (MK ? MK.draft() : null) };
}
