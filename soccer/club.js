/* Run The Pitch: the club side (Club Draft and The Club Cup).
 *
 * Pure functions over the player data the game already loads. No DOM, no network, so
 * soccer/check-club.mjs runs it in node. The page (soccer/index.html) owns the screens.
 *
 * WHAT THE DATA IS. Every row in data/players_all.json is a World Cup player, tagged with
 * the club he was at during that World Cup (club_at_tournament). A club and a single year is
 * too thin to spin (88 hold ten men), so the unit is A CLUB AND A DECADE: "Barcelona, 2010s".
 * A man who went to three World Cups from one club in one decade is one man in that unit,
 * at his best rating, and the unit remembers which World Cups he went to.
 *
 * NAMES (the owner's calls, 2026-11-26). "Use club names, but not brands if there are brands
 * involved": clubs show by their plain common name in text, never a crest, and where the name
 * carries a company's brand, NAMES gives the city or the unbranded name. This is the one place
 * a shown name is decided, so a later change (a lawyer's answer, say) is a line here.
 *
 * ONE CLUB ACROSS ITS ERAS, UNDER THE NAME OF ITS TIME. "If a name changed from the 80s to the
 * 10s, it would show as the old name if it landed in the 80s and the new name with the 10s."
 * The data's club_id (the Rosters Agent's, one per club across every name it has had) is the
 * club; the name shown for a decade is the name most of its men carry in that decade. Rows
 * with no club_id yet fall back to the name, with the spelling pairs below folded.
 */
(function (root) {
  'use strict';

  /* Not clubs. Men listed here are left off the club side. */
  var SKIP = { 'Free agent': 1, 'Free agent [ a ]': 1, 'Unattached': 1, 'United States Soccer Federation': 1 };

  /* Rights requests (vault: agents/run-the-pitch/run-the-pitch-rights-runbook.md). A club
   * listed here, by club_id or by the name the game shows, is left off the club side: it is
   * never spun and never met in the cup. To rename one instead, add it to NAMES below.
   * One line, one bump of this file's ?v=, and it is done. */
  var HIDE = {};
  function hidden(u) { return !!(u && (HIDE[u.id] || HIDE[u.club])); }

  var NAMES = {
    /* a company's brand in the name: show the city or the unbranded common name */
    'Bayer Leverkusen': 'Leverkusen',
    'Bayer Uerdingen': 'Uerdingen',
    'RB Leipzig': 'Leipzig',
    'Red Bull Salzburg': 'Salzburg',
    'Red Bull Bragantino': 'Bragantino',
    'New York Red Bulls': 'New York (Harrison)',
    'FC Carl Zeiss Jena': 'Jena',
    'Evian': 'Thonon Gaillard',
    'Swarovski Tirol': 'Tirol Innsbruck',
    'TJ Slovan CHZJD': 'Slovan Bratislava',
    'Cruz Azul': 'La Máquina (Mexico City)',
    'Supersport United': 'Pretoria United',
    'Petro Atlético': 'Atlético Luanda',
    'Daewoo Royals': 'Busan',
    'Busan Daewoo Royals': 'Busan',
    'Hyundai Horangi': 'Ulsan',
    'Ulsan Hyundai': 'Ulsan',
    'Ulsan Hyundai Horangi': 'Ulsan',
    'Jeonbuk Hyundai Motors': 'Jeonbuk',
    'POSCO Atoms': 'Pohang',
    'Suwon Samsung Bluewings': 'Suwon Bluewings',
    'Lucky-Goldstar Hwangso': 'Seoul',
    'LG Cheetahs': 'Anyang',
    'Anyang LG Cheetahs': 'Anyang',
    'Yukong Elephants': 'Bucheon',
    'Bucheon SK': 'Bucheon',
    'Ilhwa Chunma': 'Seongnam',
    'Cheonan Ilhwa Chunma': 'Seongnam',
    'Seongnam Ilhwa Chunma': 'Seongnam',
    'Daejeon Hana Citizen': 'Daejeon',
    'JEF United': 'Ichihara',
    'JEF United Ichihara': 'Ichihara',
    'Guangzhou Evergrande': 'Guangzhou',
    'Guangzhou R&F': 'Guangzhou City',
    'Hebei China Fortune': 'Hebei',
    'Beijing Guoan': 'Beijing',
    'Beijing Sinobo Guoan': 'Beijing',
    'Shandong Luneng': 'Shandong Taishan',
    'Shandong Luneng Taishan': 'Shandong Taishan',
    'Tianjin Quanjian': 'Tianjin Tianhai',
    'Tianjin TEDA': 'Tianjin Jinmen Tiger',
    'Tianjin Teda': 'Tianjin Jinmen Tiger',
    /* one club, two spellings in the data (not renames: a rename keeps the name of its time) */
    'Internazionale': 'Inter Milan',
    'AC Milan': 'Milan',
    'PSV': 'PSV Eindhoven',
    'Rapid Wien': 'Rapid Vienna',
    '1899 Hoffenheim': 'Hoffenheim',
    'TSG Hoffenheim': 'Hoffenheim',
    'Admira/Wacker': 'Admira Wacker',
    'Al Ahli': 'Al-Ahli',
    'Al Hilal': 'Al-Hilal',
    'Al Shabab': 'Al-Shabab',
    'Al Ettifaq': 'Al-Ettifaq',
    'Al Fateh': 'Al-Fateh',
    'Al Nasr': 'Al-Nasr',
    'Al Nassr': 'Al-Nassr',
    'Al Qadsiah': 'Al-Qadsiah',
    'Al Sadd': 'Al-Sadd',
    'FC Hansa Rostock': 'Hansa Rostock',
    'FC Utrecht': 'Utrecht',
    'Cotonsport Garoua': 'Coton Sport',
    'Étoile Sportive du Sahel': 'Étoile du Sahel',
    'Dinamo Minsk': 'Dynamo Minsk',
    /* a club's formal or registered name: show the plain common name (the owner's ruling). These are
       the same club under the same name, written long. A real rename is never listed here. */
    '1. FC Kaiserslautern': 'Kaiserslautern',
    '1. FC Köln': 'Köln',
    '1. FC Nürnberg': 'Nürnberg',
    '1. FC Saarbrücken': 'Saarbrücken',
    'A.C. Ajaccio': 'Ajaccio',
    'A.C. Perugia Calcio': 'Perugia',
    'A.S. Nancy-Lorraine': 'Nancy',
    'AC ChievoVerona': 'Chievo',
    'AS Reggina 1914': 'Reggina',
    'Albacete Balompié': 'Albacete',
    'Ascoli Calcio 1898': 'Ascoli',
    'Athletic Club': 'Athletic Bilbao',
    'Brescia Calcio': 'Brescia',
    'C.D. Tenerife': 'Tenerife',
    'CF Extremadura': 'Extremadura',
    'CS Sedan Ardennes': 'Sedan',
    'Cagliari Calcio': 'Cagliari',
    'Calcio Padova': 'Padova',
    'Club Atlético Osasuna': 'Osasuna',
    'Como 1907': 'Como',
    'Cádiz Club de Fútbol': 'Cádiz',
    'Córdoba CF': 'Córdoba',
    'Delfino Pescara 1936': 'Pescara',
    'Deportivo Alavés': 'Alavés',
    'Deportivo de A Coruña': 'Deportivo La Coruña',
    'En Avant de Guingamp': 'Guingamp',
    'F.C. Hansa Rostock': 'Hansa Rostock',
    'F.C. Lorient': 'Lorient',
    'FC Augsburg': 'Augsburg',
    'SSC Ancona': 'Ancona',
    'FC Girondins de Bordeaux': 'Bordeaux',
    'FC Gueugnon': 'Gueugnon',
    'FC Istres': 'Istres',
    'FC Metz': 'Metz',
    'FC St. Pauli': 'St. Pauli',
    'Gimnàstic de Tarragona': 'Gimnàstic',
    'Hércules CF': 'Hércules',
    'Levante UD': 'Levante',
    'MSV Duisburg': 'Duisburg',
    'Málaga CF': 'Málaga',
    'Novara Calcio': 'Novara',
    'Oviedo': 'Real Oviedo',
    'Piacenza Calcio': 'Piacenza',
    'RC Strasbourg Alsace': 'Strasbourg',
    'SC Freiburg': 'Freiburg',
    'SC Paderborn 07': 'Paderborn',
    'SD Eibar': 'Eibar',
    'SG Wattenscheid 09': 'Wattenscheid',
    'SSC Bari': 'Bari',
    'SSC Napoli': 'Napoli',
    'SpVgg Greuther Fürth': 'Greuther Fürth',
    'SpVgg Unterhaching': 'Unterhaching',
    'Sporting Toulon Var': 'Toulon',
    'Sporting de Gijón': 'Sporting Gijón',
    'Stade Brestois 29': 'Brest',
    'Stade Malherbe Caen': 'Caen',
    'TSG 1899 Hoffenheim': 'Hoffenheim',
    'Treviso F.B.C. 1993': 'Treviso',
    'U.C. Sampdoria': 'Sampdoria',
    'U.S. Salernitana 1919': 'Salernitana',
    'UD Las Palmas': 'Las Palmas',
    'US Boulogne': 'Boulogne',
    'US Lecce': 'Lecce',
    'Unión Deportiva Almería': 'Almería',
    'VfB Stuttgart': 'Stuttgart',
    'VfL Bochum': 'Bochum',
    'VfL Wolfsburg': 'Wolfsburg',
    'Villarreal CF': 'Villarreal'
  };

  /* Words that would put a company's brand on screen. check-club fails if a shown name holds one. */
  var BRAND_WORDS = /\b(red bull|rb|bayer|carl zeiss|evian|swarovski|chzjd|cruz azul|supersport|daewoo|hyundai|posco|samsung|goldstar|lg|yukong|sk|ilhwa|hana|jef|evergrande|r&f|china fortune|guoan|sinobo|luneng|quanjian|teda|philips)\b/i;

  var MIN_SPIN = 6;   // a club and decade must hold this many men to be spun
  var MIN_OPP = 8;    // and this many to be met in the cup
  var PAD = 60;       // a missing man in an eleven counts as this (the data's floor)

  function clubName(raw) {
    if (raw == null) return null;
    var s = String(raw).trim();
    if (!s || SKIP[s]) return null;
    return NAMES[s] || s;
  }
  function eraOf(year) { return (Math.floor(year / 10) * 10) + 's'; }
  function personKey(p) { return p.person || (p.name + '|' + p.country); }   // a pool man with no World Cup carries his own key
  function ovOf(p) { return p.overall != null ? p.overall : (p.wc_overall != null ? p.wc_overall : (p.skill_rating != null ? p.skill_rating : PAD)); }

  /* Every club and decade worth spinning. `players` are the engine's rows (each with overall). */
  function build(players) {
    var map = {};
    (players || []).forEach(function (p) {
      var shown = clubName(p.club_at_tournament);
      if (!shown || p.year == null) return;
      var id = p.club_id || ('name:' + shown);          // the club, whatever it was called then
      var era = eraOf(p.year), key = id + '|' + era;
      var u = map[key] || (map[key] = { id: id, era: era, decade: Math.floor(p.year / 10) * 10, key: key, people: {}, names: {} });
      var nm = u.names[shown] || (u.names[shown] = { n: 0, last: 0 });
      nm.n++; if (p.year > nm.last) nm.last = p.year;
      var pk = personKey(p), cur = u.people[pk];
      if (!cur) cur = u.people[pk] = { best: p, wcs: [] };
      if (cur.wcs.indexOf(p.year) < 0) cur.wcs.push(p.year);
      // his best World Cup in that shirt; the later one on a tie
      if (ovOf(p) > ovOf(cur.best) || (ovOf(p) === ovOf(cur.best) && p.year > cur.best.year)) cur.best = p;
    });
    var units = [], taken = {};
    Object.keys(map).sort().forEach(function (key) {
      var u = map[key];
      // the name of its time: what most of its men carry that decade, the later name on a tie
      var club = Object.keys(u.names).sort(function (a, b) { return u.names[b].n - u.names[a].n || u.names[b].last - u.names[a].last || (a < b ? -1 : 1); })[0];
      var squad = Object.keys(u.people).sort().map(function (pk) {
        var e = u.people[pk], copy = {};
        for (var k in e.best) copy[k] = e.best[k];
        copy.overall = ovOf(e.best);
        copy.club_side = { club: club, id: u.id, era: u.era, wcs: e.wcs.slice().sort(function (a, b) { return a - b; }) };
        return copy;
      });
      if (squad.length < MIN_SPIN) return;
      // The page finds a squad by the name and decade the wheel showed, so the pair is unique.
      // Two clubs with one shown name in one decade (it has not happened) keep the bigger squad.
      var shownKey = club + '|' + u.era, prev = taken[shownKey];
      if (prev != null) { if (units[prev].squad.length >= squad.length) return; units[prev] = null; }
      taken[shownKey] = units.length;
      units.push({ id: u.id, club: club, era: u.era, decade: u.decade, key: key, squad: squad });
    });
    return units.filter(function (u) { return u && !hidden(u); });
  }

  /* ---- The club pool (data/club_players.json, the Rosters Agent's, free Wikidata) ----
   *
   * The World Cup file knows a club only by the men it sent to World Cups. The pool knows who
   * else was there: every man with a spell at the club, World Cup or not. For a club and decade
   * the pool lists, its squad REPLACES the World Cup one (it is a superset), so a club is more
   * than its World Cup players. Clubs and decades the pool does not list keep the World Cup squad.
   *
   *   - A man is in a decade if a spell overlaps it by a year. Loans are left out.
   *   - A man who went to a World Cup is his best World Cup row (wc_ids), so his id, captaincy
   *     and awards are the ones every board already knows. A man who never did is a new row,
   *     rated by the file's rule and held under its ceiling, with no World Cups to list.
   *   - A big club has 150 men in a decade, most of them squad players. The wheel offers the
   *     best POOL_SQUAD of them, with the keepers and each line topped up, as a World Cup squad
   *     is a club's best and not its whole staff.
   *   - Only decades in clubs[id].names are built: the file's own gate for "enough men".
   */
  var POOL_SQUAD = 40, POOL_LINES = { GK: 3, DEF: 8, MID: 8, FWD: 6 };

  /* A World Cup man's rating on the club side (the owner's yes, 2026-12-23). A World Cup rating is
   * how he played at that tournament; a club decade wants how good he was then. So: the World Cup
   * nearest his spell, averaged with his career rating (skill_rating) where the file has one, then
   * 2 off for each year past two that the World Cup sits from the spell. A teenager is not rated
   * on the World Cup he starred at nine years later. Never under CLUB_FLOOR. The World Cup side
   * keeps its own numbers: this only rates the club side's copies. */
  var CLUB_FLOOR = 55;
  function clubRating(row, gap) {
    var wc = ovOf(row), sk = row.skill_rating;
    var base = (sk != null && !isNaN(sk)) ? (wc + sk) / 2 : wc;
    return Math.max(CLUB_FLOOR, Math.round(base - Math.max(0, gap - 2) * 2));
  }

  function buildPool(file, wcById, nowYear) {
    if (!file || !file.clubs || !Array.isArray(file.players)) return [];
    var now = nowYear || new Date().getFullYear(), units = [];
    var byClub = {}, wcAt = {};
    Object.keys(wcById || {}).sort().forEach(function (pid) {
      var r = wcById[pid]; if (!r || !r.club_id || r.year == null) return;
      var k = r.club_id + '|' + eraOf(r.year); (wcAt[k] = wcAt[k] || []).push(r);
    });
    // his best World Cup of the decade first, so that is the one he is kept at
    Object.keys(wcAt).forEach(function (k) { wcAt[k].sort(function (x, y) { return clubRating(y, 0) - clubRating(x, 0) || (x.player_id < y.player_id ? -1 : 1); }); });
    file.players.forEach(function (m) {
      (m.spells || []).forEach(function (sp) {
        if (sp.loan || sp.from == null) return;
        (byClub[sp.club_id] = byClub[sp.club_id] || []).push({ m: m, from: sp.from, to: sp.to == null ? now : sp.to });
      });
    });
    Object.keys(file.clubs).sort().forEach(function (id) {
      var names = file.clubs[id].names || {};
      Object.keys(names).sort().forEach(function (era) {
        var a = parseInt(era, 10), b = a + 9, club = clubName(names[era]);
        if (!club || isNaN(a)) return;
        var seen = {}, men = [];
        (byClub[id] || []).forEach(function (x) {
          if (x.from > b || x.to < a) return;
          var m = x.m, row = null, wcs = [];
          // the years of this spell inside this decade, and how far a World Cup sits from them
          var lo = Math.max(a, x.from), hi = Math.min(b, x.to);
          var gapOf = function (r) { return r.year < lo ? lo - r.year : (r.year > hi ? r.year - hi : 0); };
          (m.wc_ids || []).forEach(function (pid) {
            var r = wcById[pid]; if (!r) return;
            if (wcs.indexOf(r.year) < 0) wcs.push(r.year);
            // the World Cup nearest the spell, the better one on a tie (not his best anywhere)
            if (!row || gapOf(r) < gapOf(row) || (gapOf(r) === gapOf(row) && ovOf(r) > ovOf(row))) row = r;
          });
          var man = {};
          if (row) { for (var k in row) man[k] = row[k]; man.overall = man.wc_overall = clubRating(row, gapOf(row)); }
          else {
            man = { player_id: m.id, person: 'wd:' + m.id, name: m.name, country: m.nation || '', year: '', position: m.pos,
              overall: m.overall, wc_overall: m.overall, born: m.born || null, is_captain: false, award: '' };
          }
          var pk = personKey(man);
          if (seen[pk]) return;
          seen[pk] = 1;
          man.club_side = { club: club, id: id, era: era, wcs: wcs.sort(function (x1, y1) { return x1 - y1; }), rated: row ? 'wc' : 'rule' };
          men.push(man);
        });
        // A World Cup man the pool has no spell for (Wikidata misses some: Messi at Barcelona) is
        // still his club's man in the decade of that World Cup.
        (wcAt[id + '|' + era] || []).forEach(function (r) {
          var pk = personKey(r); if (seen[pk]) return; seen[pk] = 1;
          var man = {}; for (var k in r) man[k] = r[k];
          man.overall = man.wc_overall = clubRating(r, 0);
          man.club_side = { club: club, id: id, era: era, wcs: [r.year], rated: 'wc' };
          men.push(man);
        });
        men.sort(function (x, y) { return ovOf(y) - ovOf(x) || (x.name < y.name ? -1 : 1); });
        // the best POOL_SQUAD, then each line topped up from the men left out
        var squad = men.slice(0, POOL_SQUAD), rest = men.slice(POOL_SQUAD);
        Object.keys(POOL_LINES).forEach(function (pos) {
          var have = squad.filter(function (q) { return q.position === pos; }).length;
          for (var i = 0; i < rest.length && have < POOL_LINES[pos]; i++) {
            if (rest[i] && rest[i].position === pos) { squad.push(rest[i]); rest[i] = null; have++; }
          }
        });
        if (squad.length >= MIN_SPIN) units.push({ id: id, club: club, era: era, decade: a, key: id + '|' + era, squad: squad, pool: true });
      });
    });
    return units;
  }

  /* The pool file comes in two shapes. The first is one file: { clubs, players }. The second is an
     index, { clubs, leagues: { id: { name, file } } } with no players, and one file per league,
     { league, players }. `poolLeagues` lists the league files an index asks for; `poolFromParts`
     puts the parts back into the one-file shape `buildPool` reads. A man who played in two
     leagues is in both files under the same id: he is kept once, with every spell once. A league
     file that did not load is simply left out (its clubs stay on their World Cup squads). */
  function poolLeagues(index) {
    if (!index || !index.clubs || Array.isArray(index.players) || !index.leagues) return [];
    return Object.keys(index.leagues).sort().map(function (id) {
      var l = index.leagues[id] || {};
      return { id: id, name: l.name || id, file: typeof l.file === 'string' ? l.file : '' };
    }).filter(function (l) { return /^data\/club_players\/[a-z0-9-]+\.json$/.test(l.file); });
  }
  function poolFromParts(index, parts) {
    if (!index || !index.clubs) return null;
    if (Array.isArray(index.players)) return index;                 // the one-file shape, as it is
    var byId = {}, order = [];
    (parts || []).forEach(function (part) {
      if (!part || !Array.isArray(part.players)) return;
      part.players.forEach(function (m) {
        if (!m || m.id == null) return;
        var have = byId[m.id];
        if (!have) { have = byId[m.id] = {}; for (var k in m) have[k] = m[k]; have.spells = []; have._sp = {}; order.push(m.id); }
        (m.spells || []).forEach(function (sp) {
          var key = [sp.club_id, sp.from, sp.to, sp.loan ? 1 : 0].join('|');
          if (have._sp[key]) return;
          have._sp[key] = 1; have.spells.push(sp);
        });
      });
    });
    var out = {};
    for (var k in index) if (k !== 'leagues') out[k] = index[k];
    out.players = order.map(function (id) { var m = byId[id]; delete m._sp; return m; });
    return out;
  }

  /* The pool's squads over the World Cup ones: same club and decade, the pool wins. A World Cup
     squad shown under the same name and decade as a pool squad also gives way (one name, one squad). */
  function mergeUnits(base, pool) {
    if (!pool || !pool.length) return base;
    var keys = {}, shown = {};
    pool.forEach(function (u) { keys[u.key] = 1; shown[u.club + '|' + u.era] = 1; });
    return base.filter(function (u) { return !keys[u.key] && !shown[u.club + '|' + u.era]; }).concat(pool);
  }

  /* The club side's units: FULL SQUADS ONLY (the owner, 2026-12-09). Once the pool is a real
     pool (FULL_MIN squads or more) the wheel, the league and the cup are the pool's clubs alone:
     a club known only from the few men it sent to a World Cup is a page of unknowns, not a club.
     Under FULL_MIN (the pool missing, or a league file or two failing) the World Cup squads
     stay in, so the club side always has a wheel to spin. */
  var FULL_MIN = 200;
  function clubUnits(base, pool) {
    var out = (pool && pool.length >= FULL_MIN) ? pool.slice() : mergeUnits(base, pool);
    return out.filter(function (u) { return !hidden(u); });
  }

  /* How good a unit's best eleven is, before it is placed on the World Cup scale. */
  function strength(squad) {
    var ovs = squad.map(ovOf).sort(function (a, b) { return b - a; }).slice(0, 11);
    while (ovs.length < 11) ovs.push(PAD);
    return ovs.reduce(function (a, b) { return a + b; }, 0) / 11;
  }

  /* The sides met in The Club Cup.
   *
   * The sim's tuning (the trophy odds How to play publishes) was calibrated against the spread
   * of the World Cup opponent pool's team_overall, round by round. Club units bunch high, so a
   * raw rating would starve the early rounds and the Final of opponents. Each club side is
   * therefore RANKED by its best eleven and given the World Cup pool's rating at the same rank
   * (`wcOveralls`, every national squad's team_overall). Same spread, so the same odds. */
  function opponents(units, wcOveralls) {
    var pool = units.filter(function (u) { return u.squad.length >= MIN_OPP; })
      .map(function (u) { return { u: u, s: strength(u.squad) }; })
      .sort(function (a, b) { return a.s - b.s || (a.u.key < b.u.key ? -1 : 1); });
    var scale = (wcOveralls || []).slice().sort(function (a, b) { return a - b; });
    var n = pool.length, m = scale.length;
    return pool.map(function (x, i) {
      var q = n > 1 ? i / (n - 1) : 1;
      var teamOverall = m ? scale[Math.round(q * (m - 1))] : Math.round(x.s);
      return { country: x.u.club, year: x.u.era, squad: x.u.squad, teamOverall: teamOverall, tournamentResult: null, club: true, clubId: x.u.id || x.u.club };
    });
  }

  /* One spin: any unit `ok` accepts (the page passes "holds a man I can still draft").
   *
   * WEIGHTED BY SQUAD SIZE, ON PURPOSE. A World Cup spin always offers 22 or more men. A club
   * and decade offers 6 to 40, and most are small. An even spin made a club draft about 4 OVR
   * weaker than a World Cup draft (a greedy drafter reached 86 in 20% of club drafts against
   * 57%), which would have made the cup close to unwinnable under the published odds. Weighting
   * each unit by how many men it holds brings the two level (50% against 57%, the same median)
   * and still lets every club come up. check-club measures both sides and holds them together. */
  function spin(units, ok, rnd) {
    var able = ok ? units.filter(ok) : units;
    if (!able.length) return null;
    var total = 0, i;
    for (i = 0; i < able.length; i++) total += spinWeight(able[i]);
    var r = (rnd || Math.random)() * total;
    for (i = 0; i < able.length; i++) { r -= spinWeight(able[i]); if (r < 0) return able[i]; }
    return able[able.length - 1];
  }
  /* A unit's weight on the wheel: its men, up to a World Cup squad's 26. Past that, more men do
     not make a better spin, and the pool's big squads would crowd every other club off the wheel. */
  function spinWeight(u) { return Math.min(u.squad.length, 26); }

  /* The cup's words in place of the World Cup's, for copy the two sides share. */
  function cupWords(s) {
    if (typeof s !== 'string' || s.indexOf('orld') < 0 && s.indexOf('ORLD') < 0) return s;
    return s.replace(/FIFA WORLD CUP/g, 'THE CLUB CUP')
      .replace(/WORLD CUP/g, 'CLUB CUP')
      .replace(/Champions of the world/g, 'Champions of champions')
      .replace(/World Cup winners/g, 'Club Cup winners')
      .replace(/World Cup Winners/g, 'Club Cup Winners')
      .replace(/World Cup/g, 'Club Cup');
  }

  /* Three plain letters for a club's chip. Text only: no crest, no colours of its own. */
  function chip(club) {
    var w = String(club || '').replace(/\(.*?\)/g, '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').trim().split(/\s+/).filter(function (x) { return x && !/^\d+$/.test(x) && x.length > 1 || /^[A-Z]{2,}$/.test(x); });
    if (!w.length) return '?';
    if (w.length === 1) return w[0].slice(0, 3).toUpperCase();
    if (w.length === 2) return (w[0].slice(0, 2) + w[1].slice(0, 1)).toUpperCase();
    return (w[0][0] + w[1][0] + w[2][0]).toUpperCase();
  }

  /* ====================================================================================
   * CLUB SEASON (the owner's call, 2026-11-26: the club side plays "more of a season mode").
   *
   * A ten club league: your XI and nine club sides. Nine matches, one against each, played in
   * three blocks of three, with a transfer window after the first and second block. The table
   * decides the title. The top four go to The Club Cup: a semi-final and a final.
   *
   * Everything here is pure and takes its random numbers as `rnd`, so check-club can play
   * thousands of seasons on a fixed seed and hold the title odds.
   *
   * THE MATCH MODEL IS THE LEAGUE'S OWN. The World Cup side's simulateMatch is tuned for a
   * knockout (a penalty below 86, a boost above 90, compounding by round), which is wrong for a
   * league where a draw is a result. Here each side's goals are Poisson, with a mean that leans
   * on the rating gap. Draws, goal difference and the odd upset fall out of that on their own.
   * ==================================================================================== */
  var SEASON = {
    clubs: 10, matches: 9, blocks: [3, 3, 3], cupSpots: 4,
    // Nine opponents, drawn by rating band so every league has favourites, a middle and strugglers.
    bands: [[87, 94, 1], [82, 86, 2], [76, 81, 2], [69, 75, 2], [55, 68, 2]],
    goals: 1.3,     // a side's mean goals against an equal
    lean: 0.07     // how hard a rating point leans the means
  };

  function poisson(mean, rnd) {
    var l = Math.exp(-mean), k = 0, p = 1;
    do { k++; p *= rnd(); } while (p > l && k < 12);
    return k - 1;
  }
  /* One league match between ratings a and b: [goals for a, goals for b]. */
  function matchGoals(a, b, rnd) {
    var d = (a - b) * SEASON.lean;
    return [Math.min(7, poisson(SEASON.goals * Math.exp(d / 2), rnd)), Math.min(7, poisson(SEASON.goals * Math.exp(-d / 2), rnd))];
  }

  /* Nine opponents from the cup's pool, by band. A thin band borrows its nearest neighbours. */
  function seasonOpponents(pool, rnd) {
    var left = pool.slice(), out = [];
    SEASON.bands.forEach(function (b) {
      for (var n = 0; n < b[2]; n++) {
        var idx = [];
        left.forEach(function (o, i) { if (o.teamOverall >= b[0] && o.teamOverall <= b[1]) idx.push(i); });
        if (!idx.length) {   // nobody left in the band: the closest rating to its middle
          var mid = (b[0] + b[1]) / 2, best = -1, gap = 1e9;
          left.forEach(function (o, i) { var g = Math.abs(o.teamOverall - mid); if (g < gap) { gap = g; best = i; } });
          if (best < 0) return;
          idx = [best];
        }
        var got = left.splice(idx[Math.floor(rnd() * idx.length)], 1)[0];
        out.push(got);
        // ONE SQUAD A CLUB (the owner, 2026-12-09): a league never holds two decades of one club.
        var club = got.clubId || got.country;
        left = left.filter(function (o) { return (o.clubId || o.country) !== club; });
      }
    });
    return out;
  }

  /* A new season. Team 0 is the player. The fixture list is the circle method: nine rounds,
     every side plays once a round and meets every other side once. */
  function seasonStart(pool, rnd) {
    var opps = seasonOpponents(pool, rnd);
    var teams = [{ you: true, name: 'YOUR XI', era: '', ovr: 0, squad: null }].concat(opps.map(function (o) {
      return { you: false, name: o.country, era: o.year, ovr: o.teamOverall, squad: o.squad };
    }));
    var n = teams.length, order = [];
    for (var i = 1; i < n; i++) order.push(i);
    for (var j = order.length - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)), t = order[j]; order[j] = order[k]; order[k] = t; }
    var rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var ring = [0].concat(order), pairs = [];
      for (var x = 0; x < n / 2; x++) pairs.push([ring[x], ring[n - 1 - x]]);
      rounds.push(pairs);
      order.unshift(order.pop());
    }
    return { teams: teams, rounds: rounds, md: 0, mine: [],
      rows: teams.map(function () { return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }) };
  }

  /* The player's opponent on matchday `md` (0 based), as a team. */
  function seasonOpponentAt(season, md) {
    var pair = season.rounds[md].filter(function (p) { return p[0] === 0 || p[1] === 0; })[0];
    return season.teams[pair[0] === 0 ? pair[1] : pair[0]];
  }

  /* Play the next `count` matchdays at the player's current rating. Returns the player's results. */
  function seasonPlay(season, userOvr, count, rnd) {
    var played = [];
    for (var c = 0; c < count && season.md < season.rounds.length; c++) {
      season.rounds[season.md].forEach(function (pair) {
        var a = pair[0], b = pair[1];
        var ra = a === 0 ? userOvr : season.teams[a].ovr, rb = b === 0 ? userOvr : season.teams[b].ovr;
        var g = matchGoals(ra, rb, rnd), A = season.rows[a], B = season.rows[b];
        A.p++; B.p++; A.gf += g[0]; A.ga += g[1]; B.gf += g[1]; B.ga += g[0];
        if (g[0] > g[1]) { A.w++; B.l++; A.pts += 3; } else if (g[0] < g[1]) { B.w++; A.l++; B.pts += 3; } else { A.d++; B.d++; A.pts++; B.pts++; }
        if (a === 0 || b === 0) {
          var mine = a === 0 ? g[0] : g[1], theirs = a === 0 ? g[1] : g[0], opp = season.teams[a === 0 ? b : a];
          var res = { md: season.md + 1, opp: opp, gf: mine, ga: theirs, res: mine > theirs ? 'W' : (mine < theirs ? 'L' : 'D') };
          season.mine.push(res); played.push(res);
        }
      });
      season.md++;
    }
    season.teams[0].ovr = userOvr;
    return played;
  }

  /* The table: points, goal difference, goals for, then the name (a full tie is rare and neutral). */
  function seasonTable(season) {
    return season.teams.map(function (t, i) {
      var r = season.rows[i];
      return { i: i, you: t.you, name: t.name, era: t.era, ovr: t.ovr, p: r.p, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, gd: r.gf - r.ga, pts: r.pts };
    }).sort(function (a, b) { return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || (a.name < b.name ? -1 : 1); })
      .map(function (row, k) { row.pos = k + 1; return row; });
  }

  /* The Club Cup: the top four. 1 v 4 and 2 v 3, then a final. A level cup tie goes to
     penalties, a coin that leans a little on the rating. Returns the player's cup, or
     { qualified: false }. `result` is 'winner', 'finalist' or 'semi'. */
  function seasonCup(season, userOvr, rnd) {
    var table = seasonTable(season), top = table.slice(0, SEASON.cupSpots);
    var me = top.filter(function (r) { return r.you; })[0];
    if (!me) return { qualified: false, table: table };
    var rate = function (row) { return row.you ? userOvr : row.ovr; };
    var tie = function (a, b) {
      var g = matchGoals(rate(a), rate(b), rnd), pens = false, aWins;
      if (g[0] === g[1]) { pens = true; aWins = rnd() < 0.5 + Math.max(-0.2, Math.min(0.2, (rate(a) - rate(b)) * 0.01)); }
      else aWins = g[0] > g[1];
      return { a: a, b: b, ga: g[0], gb: g[1], pens: pens, winner: aWins ? a : b };
    };
    var semis = [tie(top[0], top[3]), tie(top[1], top[2])];
    var mine = semis[0].a.you || semis[0].b.you ? semis[0] : semis[1], other = mine === semis[0] ? semis[1] : semis[0];
    var view = function (t) {
      var youA = t.a.you;
      return { opp: youA ? t.b : t.a, gf: youA ? t.ga : t.gb, ga: youA ? t.gb : t.ga, pens: t.pens, won: t.winner.you === true };
    };
    var out = { qualified: true, table: table, seed: me.pos, semi: view(mine), final: null, result: 'semi' };
    if (out.semi.won) {
      var f = tie(mine.winner, other.winner);
      out.final = view(f);
      out.result = out.final.won ? 'winner' : 'finalist';
    }
    return out;
  }

  /* A transfer window signing: the man replaces the weakest player in his own position.
     Returns that pick's index, or -1 when the squad has nobody in his position. */
  function swapTarget(picks, man) {
    var idx = -1, low = 1e9;
    picks.forEach(function (pk, i) {
      if (pk.player.position !== man.position) return;
      var o = ovOf(pk.player);
      if (o < low) { low = o; idx = i; }
    });
    return idx;
  }

  var api = { CUP: 'The Club Cup', SEASON: SEASON, matchGoals: matchGoals, seasonOpponents: seasonOpponents, seasonStart: seasonStart,
    seasonOpponentAt: seasonOpponentAt, seasonPlay: seasonPlay, seasonTable: seasonTable, seasonCup: seasonCup, swapTarget: swapTarget, MIN_SPIN: MIN_SPIN, MIN_OPP: MIN_OPP, NAMES: NAMES, SKIP: SKIP, HIDE: HIDE, clubRating: clubRating, BRAND_WORDS: BRAND_WORDS,
    clubName: clubName, eraOf: eraOf, personKey: personKey, build: build, buildPool: buildPool, poolLeagues: poolLeagues, poolFromParts: poolFromParts, mergeUnits: mergeUnits, clubUnits: clubUnits, FULL_MIN: FULL_MIN, POOL_SQUAD: POOL_SQUAD, spinWeight: spinWeight, strength: strength, opponents: opponents, spin: spin,
    cupWords: cupWords, chip: chip };
  root.RTPClub = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
