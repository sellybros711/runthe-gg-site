/* Run The Pub: HOW IT WORKS, all the rules on one card. Only ever opened by a button (`#howBtn` in the menu, "All the rules" on the home), so its words
 * come with the night's half of the page and not before. `play.js` puts them in `#how`. */
export const GUIDE = `
  <i class="grab"></i>
  <small class="eb">Guide</small>
  <h2>How it works</h2>
  <h4 class="sh">Behind the bar</h4>
  <div class="mlist hlist">
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="M9 21l2-6 3 3v3M14 18l-1-6 3 2 3 1M11 12l1-5-4 2-2 3"/></svg></i><span><b>Walk</b>Tap a tile behind the bar to walk there. Tap the floor to walk anywhere. On a keyboard, the arrow keys or WASD walk. E or Enter uses what is next to you. Space pours.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M8 3h6M11 3v4M7 10h9l-1 11H8z"/><path d="M7 14h9"/></svg></i><span><b>Pour</b>At a tap, the camera drops to the glass. Hold the button. Let go between the green rings. A perfect pour tips the most, and perfect pours in a row tip more.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M6 6h10v14H6zM16 9h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M6 6a3 3 0 0 1 5-2 3 3 0 0 1 5 2"/></svg></i><span><b>Mixed drinks</b>Mixed drinks and cocktails follow a recipe. Pour each part to its line. The closer you get, the bigger the tip.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V6"/></svg></i><span><b>Your tray</b>Pour a round, then walk it out. The tray at the bottom left shows what is on it.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M6 4h12l-2 16H8zM7 9h10"/></svg></i><span><b>Clean glasses</b>Every drink takes a clean glass. Clear the empties from the seats to the glass washer. Nobody sits at a messy seat.</span></div>
  </div>
  <h4 class="sh">Your guests</h4>
  <div class="mlist hlist">
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-2L8 14"/></svg></i><span><b>Take the order</b>A raised hand means ready to order. Tap it to take the order. Then you see what they want. Tap again to serve them. The little face is their mood. Serve the red ones first. A table is one stop: one visit takes every order and serves every drink you carry.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 10v4M17.5 10v4"/></svg></i><span><b>Cash on the table</b>Guests pay when they go. The money waits where they sat. Walk up to it and it is yours. Clearing the seat picks it up too.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg></i><span><b>Their buzz</b>The colored tag is their buzz: chatty, loud, sloppy, done. Loud and chatty tip more. Sloppy? Pour them a water. Tap the tag to cut them off.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7 19v2M17 19v2M5 11h14"/></svg></i><span><b>A safe ride home</b>Nobody drives home drunk. Call them a cab from the phone. A safe ride home earns stars.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M5 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM9 6v4M13 6v4M9 20h6"/></svg></i><span><b>Trouble</b>Sloppy patrons can start trouble. Walk over and choose: kick them out, let them stay, or fight. A brawl costs you. Swing too long and they sue. Lose and word gets out. Security handles it for you.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M6 6h10v14H6zM16 9h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M6 6a3 3 0 0 1 5-2 3 3 0 0 1 5 2"/></svg></i><span><b>Have one yourself</b>A little makes you good company. Too many and the room gets blurry.</span></div>
  </div>
  <h4 class="sh">Your regulars</h4>
  <div class="mlist hlist">
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M12 20.500S3.500 15 3.500 9.200A4.600 4.600 0 0 1 12 6.800a4.600 4.600 0 0 1 8.500 2.400C20.500 15 12 20.500 12 20.500z"/></svg></i><span><b>Hearts</b>Some guests have a name, a stool and a usual. Each has their own nights. Serve them in time, pour it perfect and see them home right. Their hearts grow and never drop. They tip more, bring a friend and leave a keepsake for the wall.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M6 6h10v14H6zM16 9h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/></svg></i><span><b>The usual</b>With a heart they need no order taken. Tap the usual once. You walk to the tap, pour it, and it goes straight to them.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 7.500h6l-.8 9H9.800z"/></svg></i><span><b>Coasters</b>Win one for every drink you first pour perfect, every regular who becomes a friend and every big night. They hang on the board behind the bar. The menu shows the ones to go.</span></div>
  </div>
  <h4 class="sh">After close</h4>
  <div class="mlist hlist">
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg></i><span><b>Upgrades</b>Open the shop after hours and buy what it shows.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M4 4h13v5H4zM17 6h3v6h-8v3M11 15h2v6h-2z"/></svg></i><span><b>Decorate</b>Make the pub yours: floors, walls, tables, booths, a bigger room, the patio. Some looks unlock when you do something great. The night's card says when.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5"/></svg></i><span><b>Your crowd</b>How you build the pub decides who walks in. A dive keeps its regulars, a sports bar draws fans, a lounge draws couples (who hate a loud room). What you pour counts too. Every piece shows what it adds.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3"/><path d="M4 20a6 6 0 0 1 12 0M19 8v6M16 11h6"/></svg></i><span><b>Hire help</b>Post an ad after hours. The hiring agent brings the list the next day. Hire one, hire two, or pass.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i><span><b>The right room</b>Every event needs the right room: a Super Bowl party needs TVs and a lot of seats, trivia needs tables, karaoke needs a stage. Each lock shows its checklist.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></i><span><b>The week</b>Every night is a day of the week. Fridays and Saturdays are packed. Book an event for tomorrow in Decorate, Events: trivia, a watch party, karaoke. Big nights come once a week from Chapter 2.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><span><b>Rushes</b>Rushes hit after work and late at night. Set a happy hour after close: cheaper drinks, more people.</span></div>
      <div class="hrow"><i class="mi"><svg viewBox="0 0 24 24"><path d="M4 20h16M7 16v-4M12 16V8M17 16V5"/></svg></i><span><b>Growing</b>Later the pub grows. Fire food at the kitchen, then grab it when it is up. Food sells, and it sobers.</span></div>
  </div>
  <div class="btns stick"><button class="btn" id="howClose">Got it</button></div>
`;
