# Change to the spec: the drink work moves out of service (owner's call)

Owner's words: "it would be awesome to be able to watch it and make it suspenseful and enjoyable watch, like how Game Dev Story does it. And I would love for there to be a way for this to not interrupt the daily gameplay. Maybe you can train staff and create drinks in the evenings or in the nights after you close, after hours, and in the morning before you open."

This wins over spec.md and api.md wherever they disagree.

## The shape
- NOTHING about a drink in the works happens while the pub is serving. No ideas, no questions, no meters in the HUD, nobody at the corner shaking it.
- The work is a SESSION, watched up close at the bar while the shop is open: after close, or in the morning before opening. One session for each drink in the works per night number (same clock as `testmix`).
- A drink takes 2 or 3 sessions (`nightsOf`), as now. Starting a drink can run its first session right away. That is the point: pick it, then watch it.
- The question the crew asks comes inside the session and waits for the player.
- Your perfect pours in service are still worth points (max 10 a night). They are saved up and go in at the start of the next session: a reason to pour well, with nothing on screen in service but the usual perfect pour.
- Nobody loses a session by forgetting. If one is due when the pub opens, it runs by itself, unseen, with the plain answer to any question, and the morning says so in one short line.
- Finished drinks go to the critics as now. Bartender's choice and serving the drinks stay in service: that is play, not making.
- Points a drink earns, scores and money should land where the tuning has them now. This moves when it happens, not how strong it is.

## Rules side
- Command `craft` (and `craft 'q'` for the second drink): runs the session due. Deterministic. Replayed by the server like any other. A "why not" helper beside it.
- It leaves the whole session as data for the scene to play, in order:
  `S.lw = { id, beats: [{ who, stat, v, run?, hush? }], ask?, from: {taste,looks,kick,twist}, to: {...}, pours, last }`
  `run` marks an inspired burst. `hush: 1` marks a moment when someone nearly had it and did not. `last` is the final session. If a question comes, the beats after it are worked out once `advise` is sent.
- `S.lab.best` or a helper: the player's best drink so far in each stat and in total, so the scene can draw a line to beat.
- The sim's result is the same whether the scene is watched, sped up or skipped.
- Write the final shapes in api.md first, then build.

## Scene side
- A session is 15 to 25 seconds, close up, crew faces large, on the phone first. It replaces the at-work drawing in service and the HUD meters.
- Make it suspenseful:
  - It starts slow and picks up. Points pop off whoever had them and fly into four big glasses.
  - A thin line on each glass marks your best drink so far. Coming up to it should be felt (sound, light, the crew leaning in). Passing it is a small cheer.
  - The hush: someone stops, the room goes quiet, a held breath, then either "Inspired!" and a burst, or a shrug and a laugh. The player must not be able to tell which.
  - The technique is what they are doing with their hands. Two or three crew at work, the rest watching and reacting.
  - The last session ends on the tasting you have built, then straight to naming the drink.
- One tap speeds it up. "Skip" jumps to the end with the glasses filled. Reduced motion as before.
- Nothing about the final score is given away before the critics.

## Not decided yet: do NOT build
- Training staff after hours. The lead is asking the owner how it should work. Leave room for it beside `craft`.
