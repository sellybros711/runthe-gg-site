/* RING CHASERS: MAKE IT YOURS. A club of your own: its city and name, two colors, a crest and an arena. The three clubs in sim.js are the quick starts, and a club made here is a record of the same kind.
   The top half is rules and runs in node too (tools/kits.mjs, tools/names.mjs). The bottom half is the pages: making one, and changing a little of it later.

     a club     { own: 1, city, name, abbr, arena, m, s, em, sh, c, d, t, kit, sig, mark }
                m, s: its main and its second color, keys of COLORS. em: its emblem, a key of EMBLEM. sh: the shield round it, a key of SHAPE. Everything after that is worked out from those by make().
                c, d, t: the color of its panels and its paint, the dark of it, and the trim. kit: what KITS.of sews its three shirts from. sig: what its own set is called.
                mark: a word no other picture has. Every picture the game keeps is kept under it, so it changes whenever anything you can see does
     MAKER.make(what you picked)       the record. It takes nothing on trust: names are cleaned, and colors, emblem and shield have to be ones we have
     MAKER.dress(m, s)                 can these two be worn? { no: why not } or the colors, and in say what was moved so they can
     MAKER.read(kind, text)            { v, no }: a name as it will be kept, and why it cannot be
     MAKER.mend(club)                  a club out of a save, made again
     MAKER.then(S, year)               who the club was that season
   MAKER.begin(o), MAKER.desk()      the pages: making one, and what can be changed later
   A name is only ever letters, digits, spaces, dots, hyphens and an apostrophe by the time it is kept (read), so there is nothing in it a page could take for anything but words */
(function (root) {
const K = root.KITS || (typeof require !== 'undefined' ? require('./kits.js') : null), WHITE = '#fdfbf5', INK = '#14161f', CREAM = '#fff6e4', GOLD = '#ffc83a', GO = '#ee4f14';
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };

/* ---------- THE COLORS. Each is two: as cloth (deep enough for a white number, and nowhere near the boards of a floor) and as trim (bright enough to be seen on any of the others). Picked by hand, held by tools/kits.mjs ---------- */
const COLORS = {
  red: ['Red', '#b3262e', '#f2646b'], maroon: ['Maroon', '#7a2140', '#e08aa6'], rose: ['Rose', '#b03060', '#ffb3c9'], plum: ['Plum', '#8a2a78', '#f08ad8'], purple: ['Purple', '#5b3f92', '#c3a3f0'], indigo: ['Indigo', '#40307c', '#aea2f5'], navy: ['Navy', '#1f3560', '#93b0e0'],
  royal: ['Blue', '#2150a8', '#84aef8'], sky: ['Sky blue', '#2a6ca3', '#8fd0f5'], teal: ['Teal', '#0f7f86', '#5fd6d3'], green: ['Green', '#1c7048', '#5ed092'], forest: ['Forest', '#1f4f35', '#8cc4a0'], lime: ['Lime', '#3f7a1d', '#b4e84e'], olive: ['Olive', '#5f6b1e', '#cdd65c'],
  gold: ['Gold', '#7d540c', '#ffc83a'], orange: ['Orange', '#b84a10', '#ff9f45'], rust: ['Rust', '#96361a', '#f0956a'], brown: ['Brown', '#5f3d24', '#dcae7c'], black: ['Black', '#23242e', '#9da1b0'], silver: ['Silver', '#4a5464', '#d3dae2'], white: ['White', '#4a5464', '#fdfbf5']
}, HUES = Object.keys(COLORS);
/* is it one of ours? A save can say anything, and every object knows a word like constructor */
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/* the nearest shade that passes: as it is, or a little lighter, or a little darker, whichever comes first. far: how far it may go */
const nearest = (c, ok, far_) => { for (let k = 0; k <= (far_ || .5); k += .04) for (const to of ['#ffffff', '#000000']) { const q = k ? mix(c, to, k) : c; if (ok(q)) return q; } return null; };
/* how plain a trim has to be against what it is sewn on, and how far the second dark shirt has to be from the first */
const TRIM = 2.2, OTHER = 24, BOARDS = K.floor(null), body = c => K.apart({ c }, { c: WHITE }) && K.clear({ c }, BOARDS) && K.lab(c)[0] <= 60 && K.contrast(WHITE, c) >= K.RULE.number && K.far(c, K.CREW.stripe.mean) >= K.CREW_FAR + 2;   // the last one: nobody is dressed like an official
/* THE PANELS (PARTS.wear mixes them from d). What is written on them, the orange key, gold, and the eight category colors have to stay plain on it. If they do not, d goes darker until they do */
const CATS = ['#ffb0ca', '#bf93ff', '#cdf552', '#17c49b', '#3f82f6', '#8ceaff', '#3a9a3c', '#e63bb6'], WANT = { cream: 7, mute: 4.5, gold: 5, go: 3, cat: 3, good: 4.5 }, panels = (c, d) => { const mat = mix(d, INK, .5), mat2 = mix(d, INK, .28), mute = mix(c, '#ffffff', .76), on = (a, l) => Math.min(...l.map(b => K.contrast(a, b))), both = [mat, mat2]; return { cream: on(CREAM, both), mute: on(mute, both), gold: on(GOLD, both), go: on(GO, [mat]), cat: Math.min(...CATS.map(q => on(q, [mat]))), good: Math.min(on('#83e6a0', both), on('#ffa592', both)) }; };
const plain = (c, d) => { const p = panels(c, d); return Object.keys(WANT).every(k => p[k] >= WANT[k]); };
/* when a second color cannot be a third shirt beside the main one, this is what the third shirt is */
const KIN = { maroon: 'black', indigo: 'sky', navy: 'sky', forest: 'black', olive: 'black', rust: 'black', black: 'red', silver: 'black' };
const dressed = {}; function dress(m, s) {
  if (!has(COLORS, m) || !has(COLORS, s)) return { no: 'We do not have that color.' }; const key = m + '.' + s; if (dressed[key]) return dressed[key]; const A = COLORS[m], B = COLORS[s], no = w => dressed[key] = { no: w };
  if (m === 'white') return no('Your home shirt is white already.'); if (m === s) return no(`${A[0]} is your main color.`);
  const say = [], away = A[1], c = K.paint(away), trim = nearest(B[2], q => K.contrast(q, away) >= TRIM && K.far(q, away) >= 34, .6), third = q => body(q) && K.far(q, away) >= OTHER, own = nearest(B[1], third, .32), kin = KIN[m], alt = own || kin && kin !== s && nearest(COLORS[kin][1], third, .2); if (!trim || !alt) return no(`Too close to ${A[0].toLowerCase()}.`);
  const back = nearest(A[2], q => K.contrast(q, alt) >= TRIM && K.far(q, alt) >= 34, .6) || WHITE, t = nearest(B[2], q => K.contrast(q, c) >= 3, .8) || '#ffffff'; if (!own) say.push(`The third shirt is ${COLORS[kin][0].toLowerCase()}. ${s === 'white' ? 'Home is white already.' : `A dark ${B[0].toLowerCase()} is too close to ${A[0].toLowerCase()}.`}`); else if (s === 'white') say.push('The third shirt is gray. Home is white already.'); else if (alt !== B[1]) say.push(`${B[0]} is a shade ${K.lab(alt)[0] > K.lab(B[1])[0] ? 'lighter' : 'darker'} on the third shirt, so nobody mixes it up with ${A[0].toLowerCase()}.`); else if (trim !== B[2]) say.push(`${B[0]} is a shade lighter here, so you can see it on ${A[0].toLowerCase()}.`);
  let d = mix(c, '#000000', .28); for (let i = 0; i < 20 && !plain(c, d); i++) d = mix(d, '#000000', .06);
  return dressed[key] = { c, d, t, kit: [away, trim, alt, back, 'm' + c], say };
}

/* ---------- THE NAMES ---------- */
const LONG = { city: 18, name: 16, arena: 22, abbr: 4 }, WHAT = { city: 'a city', name: 'a club name', arena: 'what the arena is called' };
const LIKE = { 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'ł': 'l', 'þ': 'th', 'ı': 'i', 'Ø': 'O', 'Æ': 'AE', 'Œ': 'OE', 'Đ': 'D', 'Ł': 'L', 'Þ': 'Th', '\u2018': "'", '\u2019': "'", '\u02bc': "'", '`': "'", '_': ' ', '&': ' and ' };
const latin = s => [...String(s == null ? '' : s).slice(0, 400).normalize('NFKD').replace(/[\u2010-\u2015\u2212]/g, '-')].map(c => LIKE[c] || c).join('').replace(/[\u0300-\u036f]/g, '');
const tidy = s => latin(s).replace(/[^A-Za-z0-9 .'-]+/g, ' ').replace(/([.'-])[.'-]+/g, '$1').replace(/(^| )[.'-]+(?= |$)/g, ' ').replace(/ +/g, ' ').trim();
const fold = s => tidy(s).toLowerCase().replace(/[^a-z0-9]/g, '');

/* WHAT WE WILL NOT PUT ON A SIGN. Turned round by thirteen letters, so nobody has to read them here. ANY: wherever it is inside a word. WORD: only a word of its own (with an s on the end or without), because it sits inside honest ones. LETTERS: only for the scoreboard.
   It sees through capitals, accents, doubled letters, digits and signs for letters (5, 0, 1, 3, @, $), look-alike letters from Greek and Russian, dots and spaces between, and a word split over the two fields. FINE is taken out first.
   It knows English and a few words of Spanish, French and German. It does not know every language, a new word, an insult made of clean words, or a real person's name */
const turn = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)), list = s => turn(s).split(' ');
const ANY = list('shpx cuhpx sipx fuvg phag avttre avttn avttn avtyrg snttbg ovgpu juber fyhg encvfg chffl chffvr qvyqb cravf intvan nffubyr nefrubyr wvmm pbpxfhpx qvpxurnq qvpxfhpx uvgyre jrgonpx entuurnq gbjryurnq genaavr genaal ergneq erqfxva cbea crqbcuvy cnrqb zbyrfg vaprfg wnpxnff qhzonff onfgneq obyybpx zvreqn craqrwb znevpba pnoeba chgnva fpurvffr greebevf nydnrqn oybjwbo unaqwbo phzfubg fcrez jnaxre ubybpnhfg xxxynm rwnphyng snpxra gjngf fcnfgvp'), WORD = list('shx shpx fuvg spx shd nff nffr nmm phz gvg gvggvr gvggl obbo pbpx qvpx cevpx cvff cvffrq gheq jnax gjng nany nahf frzra encr encre anmv urvy xxx xvxr fcvp fcvpx puvax puvaxl tbbx ornare pbba wnc cnxv qlxr snt ubzb arteb arteb qnexvr fnzob fdhnj vawha crqb chgn chgb zreqr phagl fuvm ubr phpx fuvgr envfgvn'), LETTERS = list('avt ate ltf xlf fgq frk jgs tbx pag qvx qvp pbx cvf chf int fuk cbb crr fug shp sph afsj zvys gub wvm phx nmm qzo ncr'), FINE = ['scunthorpe', 'shiitake', 'therapist', 'peacock', 'hancock', 'cockatoo', 'cockpit'];
const LEET = { 0: 'o', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't', '\u20ac': 'e', '\u00a3': 'l', '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u043a': 'k', '\u043c': 'm', '\u0442': 't', '\u0432': 'b', '\u043d': 'h', '\u0455': 's', '\u03b1': 'a', '\u03bf': 'o', '\u03b5': 'e', '\u03b9': 'i', '\u03ba': 'k', '\u03c5': 'u', '\u03c1': 'p', '\u03bd': 'v' };
const loose = w => [...w].map(c => c + '+').join(''), ANYR = new RegExp(ANY.map(loose).join('|')), WORDR = new RegExp(`^(${WORD.map(loose).join('|')})(e?[sz]+)?$`), STRONG = new RegExp(ANY.slice(0, 1).concat(ANY.slice(4, 11), ANY.slice(12, 13)).map(loose).join('|'));
function foul(...parts) {
  for (const one of ['i', 'l']) { const read_ = s => [...latin(s).toLowerCase()].map(c => c === '1' ? one : LEET[c] || c).join(''), all = parts.map(read_), W = all.flatMap(s => s.split(/\s+/)).map(w => FINE.reduce((a, f) => a.replace(f, ''), w.replace(/[^a-z]/g, ''))).filter(Boolean);
    if (W.some(w => ANYR.test(w) || WORDR.test(w))) return true; if (all.some(s => s.split(/[^a-z]+/).some(w => WORDR.test(w)))) return true;
    /* spelled out: a run of crumbs of one or two letters is one word */ const run = []; let q = ''; for (const w of [...all.flatMap(s => s.split(/[^a-z]+/)).filter(Boolean), '...']) { if (w.length < 3) q += w; else { if (q.length > 2) run.push(q); q = ''; } } if (run.some(w => ANYR.test(w) || WORDR.test(w))) return true;
    /* and the worst of them, across everything */ if (STRONG.test(W.join(''))) return true; }
  return false;
}
/* a real club: its town and its name together. A town alone is fine, and so is a name alone */
const NICK = { la: 'losangeles', ny: 'newyork', nyc: 'newyork', okc: 'oklahomacity', philly: 'philadelphia', nola: 'neworleans', dc: 'washington', sf: 'goldenstate', sanfrancisco: 'goldenstate' }, CALLED = { sixers: '76ers', sonics: 'supersonics', cavs: 'cavaliers', blazers: 'trailblazers', mavs: 'mavericks', wolves: 'timberwolves' }, TOWNS = () => ((root.RAW || {}).T || []);
let real = null; const clubs = () => real || (TOWNS().length ? real = new Set(TOWNS().flatMap(([, c, n]) => { const a = fold(c), b = fold(n), short = [b, ...Object.keys(CALLED).filter(k => CALLED[k] === b)], towns = [a, ...Object.keys(NICK).filter(k => NICK[k] === a)]; return towns.flatMap(t => short.flatMap(q => [t + q, t + q.replace(/s$/, '')])); })) : new Set());
const taken = (city, name) => clubs().has(fold(city) + fold(name));
/* A NAME, READ: what will be kept, and why it cannot be. Empty is not a mistake yet, only not done */
function read(kind, text) {
  const n = LONG[kind]; if (kind === 'abbr') { const v = tidy(text).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n); return { v, no: !v ? 'Give it letters.' : v.length < 3 ? 'Three or four letters.' : !/[A-Z]/.test(v) ? 'Use at least one letter.' : foul(v) || LETTERS.includes(v.toLowerCase()) || foul(text) ? 'Not on our scoreboard. Try others.' : '' }; }
  let v = tidy(text); if (kind === 'name') v = v.replace(/^the (?=\S)/i, ''); const long = v.length > n; v = v.slice(0, n).replace(/( [.'-]*|[-'])+$/, ''); v = v.split(' ').map(w => /^[a-z]/.test(w) && !/[A-Z]/.test(w) && !/^(of|and|the|by|on)$/.test(w) ? w[0].toUpperCase() + w.slice(1) : w).join(' '); if (v) v = v[0].toUpperCase() + v.slice(1);
  const lost = [...String(text || '').trim()].length && !/[A-Za-z]/.test(v); return { v, long, no: lost ? 'The sign only has the letters A to Z.' : !v ? `Type ${WHAT[kind]}.` : v.replace(/[^A-Za-z0-9]/g, '').length < 2 ? 'Two letters or more.' : foul(text) || foul(v) ? 'We cannot put that on a sign. Try another.' : '' };
}
const pair = (city, name) => foul(city, name) ? 'We cannot put that on a sign. Try another.' : taken(city, name) ? 'The league has that club already.' : '';
/* three or four letters for the scoreboard: a letter a word, or the start of the town */
function short(city, name) { const c = city.replace(/[^A-Za-z0-9 -]/g, '').split(/[ -]+/).filter(Boolean), n = name.replace(/[^A-Za-z0-9 -]/g, '').split(/[ -]+/).filter(Boolean), C = c.join(''), N = n.join(''), first = l => l.map(w => w[0]).join(''); return [first([...c, ...n]), C.slice(0, 3), C.slice(0, 2) + N.slice(0, 1), N.slice(0, 3), C.slice(0, 1) + N.slice(0, 2), C.slice(0, 1) + N.slice(0, 3), 'CLUB'].map(s => s.toUpperCase()).find(s => s.length < 5 && !read('abbr', s).no); }

/* ---------- OUR OWN WORDS, for when nobody can think of one. A name comes with an emblem that goes with it ---------- */
const PLACE = ['Alder,Bramble,Cinder,Clover,Ember,Foxglove,Gull,Harrow,Hazel,Juniper,Kettle,Marble,Marrow,Pepper,Plum,Quill,Raven,Rook,Saltbox,Sorrel,Tallow,Thimble,Tinder,Whistle,Wicker'.split(','), 'Bay,Bluff,Cove,Crossing,Falls,Ferry,Harbor,Heights,Hollow,Junction,Landing,Mills,Point,Springs'.split(',')];
const ARENA = ['Brickyard,Canal,Cobbler,Copperline,Ferry Street,Foundry,Granary,Harvest,Juniper,Lantern,Marigold,Millrace,Old Depot,Orchard,Quarry,Signal,Tanner,Tidewater,Union Row,Water Street,Weathervane'.split(','), 'Arena,Coliseum,Dome,Fieldhouse,Gardens,Hall,Pavilion'.split(',')];

/* ---------- THE CREST: an emblem fourteen by fourteen, on a shield. # white, o the second color, x ink. Half a picture is turned over to make the other half ---------- */
const SHAPE = { shield: ['Shield', '9px 9px 23px 23px'], oval: ['Oval', '50%'], block: ['Block', '9px'], arch: ['Arch', '23px 23px 9px 9px'], leaf: ['Leaf', '20px 5px'] };
const EMBLEM = {
  wolf: ['Wolf', 'Graywolves,Howlers', '.#.....|.##....|.###...|.#o##..|.#oo###|.######|.######|.#xx###|.##xx##|..#####|...####|....###|....#xx|.....##'],
  bear: ['Bear', 'Kodiaks,Honey Bears', '.##....|####...|#oo####|#oo####|.######|.######|.##x###|.######|.###ooo|.##oooo|.##ooxx|..#oooo|...#ooo|....###'],
  stag: ['Stag', 'Antlers,Whitetails', '#.#....|#.#..#.|###.##.|.####..|...##..|..#####|.######|..#x###|...####|...####|....###|....###|....oxx|.....oo'],
  rabbit: ['Rabbit', 'Jackrabbits,Hares', '..##...|..#o#..|..#o#..|..#o#..|..#o##.|..#####|.######|.######|.#xx###|.######|.####ox|..#####|...###x|....###'],
  frog: ['Frog', 'Bullfrogs,Croakers', '.......|.###...|#xx##..|#xx####|.######|#######|#######|#x#####|##xxxxx|.######|..#####|...oooo|....ooo|.......'],
  turtle: ['Turtle', 'Snappers,Boxbacks', '.....##|.....##|.##..##|.###ooo|..#oooo|...ooxo|..oooxo|..ooxxx|..oooxo|...ooxo|..#oooo|.###ooo|.##....|......#'],
  bee: ['Bee', 'Bumblebees,Beekeepers', '...x...|....x..|.....##|##..#xx|####.##|####ooo|.###xxx|..##ooo|....xxx|....ooo|....xxx|.....oo|......x|.......'],
  whale: ['Whale', 'Humpbacks,Breachers', '....#.#.......|.....#........|....#.#.......|....#.....#..#|..#####...##.#|.########..###|##########.##.|##x##########.|#############.|############..|oooooooo####..|.oooooo####...|..#########...|....#####.....'],
  snake: ['Snake', 'Rattlers,Copperheads', '...#####......|..#######.....|..#x##x##.....|..#######.....|...#####......|....o.##......|...o.###......|....####......|...####..##...|..####...###..|..###.....##..|..####...###..|...#########..|....#######...'],
  fish: ['Fish', 'Steelheads,Walleyes', '..............|......oo......|.....oooo.....|...#######..##|..#########.##|.##x##o##o####|.#####o##o###.|.#####o##o###.|.#####o##o####|..#########.##|...#######..##|.....ooo......|......o.......|..............'],
  crab: ['Crab', 'Fiddlers,Pinchers', '##.....|##.#...|.###...|..##...|...#.x.|...##x#|..#####|.######|#######|#.#####|..#oooo|.#.####|#..#.#.|...#...'],
  anvil: ['Anvil', 'Blacksmiths,Anvils', '..............|..............|.....#########|#############.|.############.|..##########..|....######....|.....####.....|.....####.....|....######....|..##########..|..oooooooooo..|..oooooooooo..|..............'],
  hammer: ['Hammer', 'Carpenters,Roofers', '.......|.######|#######|#######|#######|.######|.....oo|......o|......o|......o|......o|......o|.....oo|.....oo'],
  anchor: ['Anchor', 'Dockhands,Deckhands', '.....oo|....o..|....o..|.....oo|...####|......#|......#|#.....#|##....#|###...#|.##...#|..##..#|...####|.....##'],
  gear: ['Gear', 'Machinists,Millwrights', '.....##|.....##|.##.###|.######|..#####|..###..|#####.o|#####.o|..###..|..#####|.######|.##.###|.....##|.....##'],
  key: ['Key', 'Locksmiths,Keymakers', '....######....|...##oooo##...|...#oo..oo#...|...#oo..oo#...|...##oooo##...|....######....|......##......|......##......|......##......|......#####...|......##.##...|......#####...|......##......|......##......'],
  lantern: ['Lantern', 'Lamplighters,Watchmen', '.....##|....#..|....#..|...####|..#####|..#.ooo|..#.ooo|..#.o##|..#.o##|..#.ooo|..#.ooo|..#####|.######|.......'],
  bell: ['Bell', 'Bellringers,Ringers', '.....##|.....##|....###|...####|...####|..#####|..#####|..#####|..#####|.oooooo|#######|#######|.....oo|.....oo'],
  ax: ['Ax', 'Lumberjacks,Timbermen', '......oo......|...##.oo.##...|..####oo####..|.#####oo#####.|.#####oo#####.|.#####oo#####.|..####oo####..|...##.oo.##...|......oo......|......oo......|......oo......|......oo......|......oo......|......oo......'],
  bolt: ['Bolt', 'Thunderclaps,Live Wires', '.......#####..|......####o...|.....####o....|....####o.....|...####o......|..#########...|..########o...|......###o....|.....###o.....|....###o......|....##o.......|...##o........|...#o.........|..............'],
  snow: ['Snowflake', 'Snowplows,Icemakers', '......#|....#.#|.....##|.#....#|.##.#.#|..###.#|#####oo|#####oo|..###.#|.##.#.#|.#....#|.....##|....#.#|......#'],
  moon: ['Moon', 'Moonlighters,Night Shift', '....#####.....|..#####.......|.####.........|.###......o...|####.....ooo..|###.......o...|###...........|###...........|####........#.|.###.......##.|.#####...####.|..##########..|....######....|..............'],
  wave: ['Wave', 'Breakers,Riptides', '..............|......#####...|....########..|...####..####.|..###......##.|..###..##..##.|.###...######.|.###....####..|####..........|#####.........|##############|oooooooooooooo|.oooooooooooo.|...oooooooo...'],
  rain: ['Rain cloud', 'Rainmakers,Downpours', '..............|.....####.....|...########...|..##########..|.############.|##############|##############|.############.|..............|..o...o...o...|..o...o...o...|.o...o...o....|.o...o...o....|..............'],
  star: ['Star', 'Stargazers,Evening Stars', '......#|......#|.....##|.....##|#####oo|.###ooo|..##ooo|...#ooo|...##oo|..#####|..###..|.##....|.#.....|.......'],
  crown: ['Crown', 'Monarchs,Regents', '.......|#.....#|#.....#|##...##|##...##|###.###|#######|#######|#######|ooooooo|#o#o#o#|ooooooo|#######|.......'],
  gem: ['Gem', 'Jewelers,Gem Cutters', '.......|..#####|.##o###|##oo###|#######|ooooooo|.##o###|..##o##|...##o#|....##o|.....##|......#|.......|.......'],
  peak: ['Peak', 'Climbers,Ridgerunners', '..............|......#.......|.....###......|....#####.....|...##o###..#..|...#ooo##.###.|..oooooo#o###.|..ooooooooo#oo|.ooooooooooooo|.ooooooooooooo|oooooooooooooo|oooooooooooooo|##############|..............'],
  pine: ['Pine', 'Evergreens,Foresters', '......#|.....##|....###|...####|....###|...####|..#####|...####|..#####|.######|#######|.....oo|.....oo|.......'],
  comet: ['Comet', 'Skywatchers,Comet Riders', '............oo|..........ooo.|.......o.ooo..|......ooooo..o|.....oooo..oo.|...#####ooooo.|..#######ooo..|.#########o...|.#########o...|.#########....|.#########....|..#######.....|...#####......|..............'],
  boat: ['Boat', 'Ferrymen,Skippers', '.......#......|......##......|.....###o.....|....####oo....|...#####ooo...|..######oooo..|.#######ooooo.|.......#......|.......#......|##############|.############.|..##########..|..............|.oo.oo.oo.oo..'],
  stripes: ['Stripes', 'Pathfinders,Trailhands', '......#|.....##|....###|...###.|..###..|.###..o|###..oo|##..ooo|#..ooo.|..ooo..|.ooo...|ooo....|oo.....|o......']
}, SIGNS = Object.keys(EMBLEM), grids = {}, grid = em => grids[em] || (grids[em] = EMBLEM[em][2].split('|').map(r => r.length === 7 ? r + [...r].reverse().join('') : r)), inkOf = { '.': 0, '#': 1, o: 2, x: 3 };
/* what is at this spot of a club's emblem, for a wall or a floor: u to the right, v down, 0 to 1. 0 nothing, 1 white, 2 the second color, 3 ink */
const cell = (cl, u, v) => cl.em && u >= 0 && u < 1 && v >= 0 && v < 1 ? inkOf[grid(cl.em)[Math.floor(v * 14)][Math.floor(u * 14)]] : 0;

/* ---------- THE RECORD ---------- */
const hash = s => { let h = 5381; for (const c of s) h = h * 33 + c.charCodeAt(0) >>> 0; return h.toString(36); };
function make(o) {
  const v = (k, or) => { const q = read(k, o[k]); return q.no ? or : q.v; }, city = v('city', 'Alder Bay'), name = v('name', 'Climbers'), bad = pair(city, name), C = bad ? 'Alder Bay' : city, N = bad ? 'Climbers' : name, m0 = has(COLORS, o.m) && o.m !== 'white' ? o.m : 'teal', s0 = has(COLORS, o.s) ? o.s : 'gold', two = dress(m0, s0).no ? HUES.find(k => !dress(m0, k).no) : s0, D = dress(m0, two), em = has(EMBLEM, o.em) ? o.em : 'peak', sh = has(SHAPE, o.sh) ? o.sh : 'shield', arena = v('arena', ''), abbr = v('abbr', short(C, N));
  const cl = { own: 1, city: C, name: N, abbr, m: m0, s: two, em, sh, c: D.c, d: D.d, t: D.t, kit: D.kit, sig: EMBLEM[em][0] }; if (arena) cl.arena = arena; cl.mark = ['own', em, sh, m0, two, hash([C, N, arena].join('|'))].join('-'); return cl;
}
/* a club out of a save. One of the three is as it was, with the arena and the letters you gave it, if you did */
function mend(cl) { if (!cl) return cl; if (cl.own) return make(cl); const o = { ...cl }; for (const k of ['arena', 'abbr']) if (k in o) { const q = read(k, o[k]); if (q.no) delete o[k]; else o[k] = q.v; } return o; }
const pick = (r, l) => l[Math.floor(r() * l.length)];
function surprise(r, keep) {
  r = r || Math.random; keep = keep || {}; for (let i = 0; i < 60; i++) { const city = `${pick(r, PLACE[0])} ${pick(r, PLACE[1])}`, em = pick(r, SIGNS), name = pick(r, EMBLEM[em][1].split(',')), m = pick(r, HUES.filter(k => k !== 'white')), s = pick(r, HUES.filter(k => !dress(m, k).no)), q = { city, name, em, m, s, sh: pick(r, Object.keys(SHAPE)), arena: arenaName(r), ...keep }; if (!pair(q.city, q.name) && !dress(q.m, q.s).no) return { ...q, abbr: short(q.city, q.name) }; } return { city: 'Alder Bay', name: 'Climbers', em: 'peak', m: 'teal', s: 'gold', sh: 'shield', arena: 'Tanner Hall', abbr: 'ABC' };
}
const arenaName = r => { for (;;) { const n = `${pick(r || Math.random, ARENA[0])} ${pick(r || Math.random, ARENA[1])}`; if (n.length <= LONG.arena) return n; } };
const then = (S, year) => { for (const w of S.was || []) if (year <= w.to) return w.club; return S.club; };
/* ONE CHANGE OF FACE EVERY TEN SEASONS, before the first practice of one. It costs a few fans */
const REBRAND = .05, DECADE = 10, mayRebrand = S => { const last = S.rebrand && S.rebrand.n, next = last ? last + DECADE : 2; return S.n < next ? last ? `Once every ${DECADE} seasons. Next in season ${next}.` : 'Not in your first season.' : S.phase !== 'plan' || S.stretch || S.hist.length ? 'Only before the first practice of a season.' : ''; }, lossOf = S => Math.round(S.fans * REBRAND);
function rebrand(S, o) { if (mayRebrand(S)) return false; const old = S.club, lost = lossOf(S); if (S.years.length) (S.was = S.was || []).push({ to: S.year - 1, club: old }); S.club = make({ ...o, arena: old.arena }); S.fans -= lost; S.rebrand = { n: S.n, y: S.year, lost, was: old.name }; return true; }

/* ---------- WHERE A NAME HAS TO FIT ---------- */
/* the scoreboard: your letters, or the name of one of the three that never got any */
const board = cl => cl.abbr || cl.name;
/* what the two in the booth call you: your name, or your letters if it is so wide that a line of theirs would not fit in its two rows. tools/booth.mjs holds SPOKEN */
const SPOKEN = 112, ears = root.document && root.document.createElement('canvas').getContext('2d'), spoken = cl => { ears.font = '700 16px Archivo, sans-serif'; return cl.abbr && ears.measureText(cl.name).width > SPOKEN ? cl.abbr : cl.name; };
/* a name for a strip so many columns wide in the small pixel letters: whole, or its last word, or the letters, or as much of it as goes */
const fit = (cl, k, cols) => { const all = cl[k].toUpperCase(), W = t => HOME.glyphs(t).length, l = [all, all.split(' ').pop(), k === 'name' && cl.own ? cl.abbr : all.split(' ')[0], cl.own ? cl.abbr : all].filter(t => t && W(t) <= cols); let t = l[0] || all; while (W(t) > cols) t = t.slice(0, -1); return t; };
/* the sign over the arena's door: its own name if it has one. On one line, or two if one would be wider than the building. wide: how wide a word comes out at a pixel size (HOME.wordW), most: the room there is */
function sign(cl, wide, most) { const t = (cl.arena || cl.name).toUpperCase(), w = t.split(' '); let rows = [t], px = .2; if (wide(t, px) > most) { if (w.length > 1) { let best = null; for (let i = 1; i < w.length; i++) { const r = [w.slice(0, i).join(' '), w.slice(i).join(' ')], v = Math.max(...r.map(q => wide(q, 1))); if (!best || v < best[0]) best = [v, r]; } rows = best[1]; px = Math.min(.15, most / best[0]); } else px = most / wide(t, 1); } return { rows, px, w: Math.max(...rows.map(r => wide(r, px))), h: rows.length > 1 ? 11 * px + .4 : 1.4, top: rows.length > 1 ? 11 * px + .2 : px === .2 ? 1.2 : .7 + 2.5 * px }; }
/* a small shield with the emblem on it, for a list or a card. Needs the page */
const badge = (cl, z) => `<i class="cr bdg" style="--c:${cl.c};--tt:${cl.t};--z:${z || 26}px;--sh:${SHAPE[cl.sh || 'shield'][1]}" aria-hidden="true">${UI.pic(PARTS.crest(cl), Math.round((z || 26) * .7))}</i>`;

const MAKER = root.MAKER = { COLORS, HUES, SHAPE, EMBLEM, SIGNS, LONG, PLACE, ARENA, WANT, CATS, REBRAND, DECADE, dress, panels, foul, read, pair, taken, short, make, mend, surprise, arenaName, then, grid, cell, mayRebrand, lossOf, rebrand, mix, board, spoken, SPOKEN, fit, sign, badge };
if (typeof module !== 'undefined') module.exports = MAKER;

/* ---------- THE PAGES. Everything from here on needs a screen ---------- */
if (!root.document || !root.UI) return;
const deep = UI.deep, doc = root.document, MAN = { p: 'SF', no: 23 }, by = id => doc.getElementById(id), low = () => innerHeight < 740;
/* the club you made last is kept on the phone, so a new run can have it again */
const mine = cl => { if (cl) UI.KEEP.set('rtr_club', cl); const q = UI.KEEP.get('rtr_club'); return q && q.own ? make(q) : null; };
const man = (cl, year, u, pose, h) => UI.bust({ ...MAN, ...KITS.of(cl, year)[u || 'home'], look: PPL.madeUp(17, MAN.p) }, pose || 'hips', 3, h), yearNow = () => UI.S ? UI.S.year : UI.year;
const shirts = cl => `<div class="k3">${[['home', 'Home'], ['away', 'Away'], ['alt', 'Third']].map(([u, n], i) => `<div><span class="pw">${man(cl, yearNow(), u, ['hips', 'hold', 'idle'][i], 190)}</span><small>${n}</small></div>`).join('')}</div>`;
/* A WORD TO TYPE: what it is, the box, and a line under it that says how it will read, or why it cannot be. Whatever was typed is only ever put on the page as text */
const field = (kind, label, hint) => `<label class="fld"><span>${label}</span><input id="f-${kind}" type="text" maxlength="${LONG[kind]}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="${kind === 'abbr' ? 'characters' : 'words'}" enterkeyhint="done" aria-describedby="e-${kind}"><small id="e-${kind}" data-hint="${hint}">${hint}</small></label>`;
const say = (kind, q, raw, more) => { const e = by('e-' + kind); if (!e) return; const no = String(raw).trim() ? q.no || more : ''; e.className = no ? 'dn' : ''; e.textContent = no || (q.v && q.v !== String(raw).trim() ? `Kept as ${q.v}` : e.dataset.hint); };

/* MAKING ONE: a few steps, one idea each, and what you are making stands on top of all of them. o: { rebrand, back, done(club) } */
let D = null, O_ = null, side = 'm', note = '';
const blank = () => ({ ...surprise(), city: '', name: '', abbr: '' }), like = cl => cl.own ? { city: cl.city, name: cl.name, abbr: cl.abbr, ours: cl.abbr !== short(cl.city, cl.name), m: cl.m, s: cl.s, em: cl.em, sh: cl.sh, arena: cl.arena || arenaName() } : { city: cl.city, name: cl.name, abbr: cl.abbr || short(cl.city, cl.name), ...{ heron: { m: 'teal', s: 'gold', em: 'wave' }, fox: { m: 'orange', s: 'gold', em: 'pine' }, owl: { m: 'purple', s: 'gold', em: 'moon' } }[cl.mark], sh: 'shield' };
const drawn = () => { const c = read('city', D.city), n = read('name', D.name), no = !c.no && !n.no && pair(c.v, n.v), cl = make({ ...D, city: c.no || no ? 'Your city' : c.v, name: n.no || no ? 'Your club' : n.v }); if (O_.rebrand && UI.S.club.arena) cl.arena = UI.S.club.arena; return cl; };
const sound = () => { const c = read('city', D.city), n = read('name', D.name), a = read('abbr', D.abbr); return !D.city || !D.name ? 'Name it first' : c.no || n.no || pair(c.v, n.v) || a.no ? 'Something needs a change' : ''; };
function begin(o) { O_ = o; side = 'm'; note = ''; D = o.from ? like(o.from) : blank(); step(0, 'push'); }
const STEPS = () => O_.rebrand ? ['names', 'colors', 'crest', 'review'] : ['names', 'colors', 'crest', 'arena', 'review'], TITLES = { names: 'Name your club', colors: 'Pick your colors', crest: 'Pick a crest', arena: 'Name the arena', review: 'Your club' };
/* what you are making: the bar on top, a man in the home shirt, and the sign on the street. The street takes a moment to build, so it waits until you stop */
let later = 0; function preview(now) {
  const cl = drawn(), e = UI.$('.pv'); if (!e) return; PARTS.wear(cl); UI.$('.pvt').innerHTML = `${badge(cl, 46)}<span><small>${cl.city}</small><b>${cl.name}</b></span><em>${sound() ? '' : cl.abbr}</em>`; UI.$('.pvm').innerHTML = man(cl, yearNow(), 'home', 'hips', low() ? 176 : 250); UI.fill();
  clearTimeout(later); const paint_ = () => { const q = UI.$('.pvs'); if (!q) return; const c = HOME.thumb(cl, { arena: UI.S ? UI.S.arena : 0, gym: 0, scout: 0 }, 'sign'); q.replaceChildren(); UI.put(q, c, low() ? 300 : 420); }; if (now) paint_(); else later = setTimeout(paint_, 260);
}
function step(k, how) {
  const L = STEPS(), id = L[k], next = L[k + 1], { bar, $, $$, on, show, flow } = UI; if (how !== 'none') note = ''; flow(true);
  const body_ = {
    names: () => `${field('city', 'City', 'A real one or your own.')}${field('name', 'Club name', 'Like Herons or Foxes.')}${field('abbr', 'On the scoreboard', 'Three or four letters.')}`,
    colors: () => { const no = q => side === 'm' ? q === 'white' && dress(q, D.s).no : dress(D.m, q).no; return `${PARTS.seg([['m', `Main: ${COLORS[D.m][0]}`], ['s', `Second: ${COLORS[D.s][0]}`]], side, 'data-side')}<div class="hues">${HUES.map(q => `<button class="hue${no(q) ? ' no' : ''}" data-h="${q}" aria-pressed="${D[side] === q}" aria-label="${COLORS[q][0]}${no(q) ? '. ' + no(q) : ''}" style="--a:${COLORS[q][side === 'm' ? 1 : 2]};--b:${COLORS[q][side === 'm' && q !== 'white' ? 1 : 2]}"></button>`).join('')}</div><p class="nt" role="status">${note || dress(D.m, D.s).say[0] || 'Your shirts, your floor and every screen wear these two.'}</p>${shirts(drawn())}`; },
    crest: () => { const cl = drawn(); return `<div class="shs">${Object.keys(SHAPE).map(q => `<button class="em" data-sh="${q}" aria-pressed="${D.sh === q}" aria-label="${SHAPE[q][0]}">${badge({ ...cl, sh: q }, 40)}</button>`).join('')}</div><div class="ems">${SIGNS.map(q => `<button class="em" data-em="${q}" aria-pressed="${D.em === q}" aria-label="${EMBLEM[q][0]}">${UI.pic(PARTS.crest(make({ ...cl, em: q })), 32)}</button>`).join('')}</div>`; },
    arena: () => field('arena', 'Arena', 'On the street, in the booth and in the paper.'),
    review: () => { const cl = drawn(); return `<section class="mat rvw"><h2>${cl.city} ${cl.name}</h2>${cl.arena ? `<p>Plays at ${cl.arena}</p>` : ''}</section>${shirts(cl)}`; }
  }, lead = { names: 'Pick your colors', colors: 'Pick a crest', crest: 'Name the arena', arena: 'Look it over' };
  const go = id === 'review' ? O_.rebrand ? PARTS.go('Make the change', `${UI.num(lossOf(UI.S))} fans leave. Not again for ${DECADE} seasons`) : PARTS.go('Take the job', 'Then you pick a year') : PARTS.go(O_.rebrand && next === 'review' ? 'Look it over' : lead[id], id === 'names' ? ' ' : ''), more = id === 'names' || id === 'arena' || id === 'colors' || id === 'crest' ? '<button class="k" data-any>Surprise me</button>' : '';
  const p = show('mkp mkp-' + id, `${bar(O_.rebrand && id === 'review' ? 'Your new look' : TITLES[id], `${k + 1} of ${L.length}`)}<div class="pv"><div class="pvs"></div><div class="pvm"></div><div class="pvt"></div></div><div class="scroll">${body_[id]()}${id === 'names' && D.city && !O_.rebrand ? '<button class="k quiet wide" data-clear>Clear everything</button>' : ''}</div><div class="foot">${more}${go}</div>`, how);
  preview(true); const again = () => { const y = $('.scroll').scrollTop; $('.scroll').innerHTML = body_[id](); UI.fill(); $('.scroll').scrollTop = y; wire(); preview(); };
  on('[data-back]', () => { clearTimeout(later); if (k) return step(k - 1, 'pop'); if (UI.S) PARTS.wear(UI.S.club); O_.back(); });
  $('.foot .go').onclick = () => { FXS.fx('tap'); if (doc.activeElement) doc.activeElement.blur(); if (id === 'names' && sound()) return; clearTimeout(later); if (next) return step(k + 1, 'push'); const cl = drawn(); FXS.fx('stamp'); O_.done(cl, D); };
  on('[data-any]', () => { const c = surprise(null, id === 'names' ? {} : { city: D.city, name: D.name }); if (id === 'names') { D = { ...D, ...c, ours: 0, arena: D.arena }; if (O_.rebrand) delete D.arena; } if (id === 'colors') { D.m = c.m; D.s = c.s; note = ''; } if (id === 'crest') { D.em = c.em; D.sh = c.sh; } if (id === 'arena') D.arena = c.arena; again(); });
  on('[data-clear]', () => { D = blank(); step(0, 'none'); });
  function wire() {
    on('[data-side]', d => { side = d.side; note = ''; again(); }); on('[data-sh]', d => { D.sh = d.sh; again(); }); on('[data-em]', d => { D.em = d.em; again(); });
    on('[data-h]', d => { const no = side === 'm' ? d.h === 'white' && dress(d.h, D.s).no : dress(D.m, d.h).no; if (no) { note = no; return again(); } note = ''; D[side] = d.h; if (dress(D.m, D.s).no) { const was_ = COLORS[D.s][0]; D.s = ['gold', 'white', 'silver', 'sky', 'red', ...HUES].find(q => !dress(D.m, q).no); note = `${was_} does not go with ${COLORS[D.m][0].toLowerCase()}. The second is ${COLORS[D.s][0].toLowerCase()} now.`; } again(); });
    const boxes = $$('.fld input'); if (!boxes.length) return; const look = () => { if (id === 'arena') { const q = read('arena', D.arena); say('arena', q, D.arena); const g = $('.foot .go'); g.disabled = !!q.no; return; } const c = read('city', D.city), n = read('name', D.name); if (!D.ours) D.abbr = c.v && n.v && !c.no && !n.no ? short(c.v, n.v) : D.abbr && c.v ? D.abbr : ''; say('city', c, D.city); say('name', n, D.name, c.no ? '' : c.v && n.v && pair(c.v, n.v)); say('abbr', read('abbr', D.abbr), D.abbr); const a = by('f-abbr'); if (doc.activeElement !== a) a.value = D.abbr; const no = sound(), g = $('.foot .go'); g.disabled = !!no; PARTS.regoing(g, lead.names, no || ' '); };
    boxes.forEach(b => { const kind = b.id.slice(2); b.value = D[kind] || ''; b.oninput = () => { D[kind] = b.value; if (kind === 'abbr') D.ours = b.value.trim() ? 1 : 0; look(); preview(); }; b.onblur = () => { const q = read(kind, D[kind]); if (q.v && !q.no) { D[kind] = q.v; b.value = q.v; look(); } }; b.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const i = boxes.indexOf(b); boxes[i + 1] && kind === 'city' ? boxes[i + 1].focus() : b.blur(); } }; }); look();
  }
  wire(); return p;
}

/* ---------- LATER, FROM YOUR DESK: the arena's name and the letters whenever you like, and once in ten seasons a new face ---------- */
const door = () => UI.place('data-mine', badge(UI.S.club, 44), 'Our club', 'The arena, the letters, the colors'), doors = () => UI.on('[data-mine]', () => desk('push'));
/* keep it: in the run as it was last saved, and as the club a new run can have again */
function kept(cl) { const S = UI.S; S.club = cl; const r = UI.KEEP.get('rtr_run'); if (r) { r.club = cl; UI.KEEP.set('rtr_run', r); } if (cl.own) mine(cl); PARTS.wear(cl); UI.top(); }
function desk(how) {
  deep(); const S = UI.S, cl = S.club, N = UI.nextUp(), no = mayRebrand(S), p = UI.show('ourc', `${UI.bar('Our club')}<div class="scroll"><section class="mat rvw">${badge(cl, 58)}<div><h2>${cl.city} ${cl.name}</h2><p>${cl.arena ? `Plays at ${cl.arena}` : 'The arena is not named yet'}</p></div></section>${shirts(cl)}${UI.place('data-ed="arena"', PARTS.ic('club', 2), cl.arena ? 'Rename the arena' : 'Name the arena', cl.arena || 'Any time you like')}${UI.place('data-ed="abbr"', PARTS.ic('plan', 2), 'Scoreboard letters', board(cl))}${UI.place('data-reb', PARTS.ic('star', 2), 'New name and colors', no || `Once every ${DECADE} seasons. ${UI.num(lossOf(S))} fans leave.`, no)}${(S.was || []).length ? `<div class="lab">Before</div><div class="rows">${S.was.map((w, i) => `<div>${badge(w.club, 34)}<span>${w.club.city} ${w.club.name}<small>Until ${w.to + 1}</small></span></div>`).reverse().join('')}</div>` : ''}</div>${UI.foot(N)}`, how); UI.onward(p, N);
  UI.on('[data-back]', () => UI.gm('pop')); UI.on('[data-ed]', d => edit(d.ed)); UI.on('[data-reb]', () => begin({ rebrand: 1, from: cl, back: () => desk('pop'), done: (c, d) => UI.sure({ ask: c.city === cl.city && c.name === cl.name ? 'Change your colors and crest?' : `Become the ${c.city} ${c.name}?`, rows: [['You get', `${c.city} ${c.name}`, 'New shirts and a new crest.', badge(c, 52)], ['You lose', `${UI.num(lossOf(S))} fans`, `${UI.num(S.fans - lossOf(S))} stay with you.`]], undo: `You cannot undo this. The next change is ${DECADE} seasons away.`, yes: 'Make the change', fn: () => { UI.shut(); if (!rebrand(S, d)) return desk('pop'); UI.KEEP.set('rtr_run', S); kept(S.club); UI.goTab('club'); } }) }));
}
function edit(kind) {
  const S = UI.S, cl = S.club, a = kind === 'arena'; UI.open(`<div class="scroll"><h2>${a ? 'Name the arena' : 'Scoreboard letters'}</h2>${field(kind, a ? 'Arena' : 'Letters', a ? 'On the street, in the booth and in the paper.' : 'Three or four letters.')}</div><div class="foot">${a ? '<button class="k" data-any>Surprise me</button>' : ''}${PARTS.go('Save it', '', '', 'data-ok')}</div>`, s => {
    const b = by('f-' + kind), ok = s.querySelector('[data-ok]'), look = () => { const q = read(kind, b.value); say(kind, q, b.value); ok.disabled = !!q.no; return q; }; b.value = cl[kind] || (a ? '' : short(cl.city, cl.name)); b.oninput = look; b.onkeydown = e => { if (e.key === 'Enter') b.blur(); }; look();
    UI.on('[data-any]', () => { b.value = arenaName(); look(); }, s); ok.onclick = () => { const q = look(); if (q.no) return; b.blur(); FXS.fx('stamp'); const n = { ...cl, [kind]: q.v }; kept(cl.own ? make(n) : n); UI.shut(); desk('none'); UI.toast(a ? `Welcome to ${q.v}.` : `${q.v} on the scoreboard.`); };
  });
}
Object.assign(MAKER, { begin, mine, door, doors, desk, edit });
})(typeof window !== 'undefined' ? window : globalThis);
