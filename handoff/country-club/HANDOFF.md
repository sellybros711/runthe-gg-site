# Country club scene, handed to Run The Course

The owner (2026-12-22), from the Golf UI chat: "I want you to send the model that you made to the agent for Run
The Course because I feel like this would be a great fit for that game."

What this is: a country club at golden hour (a grand clubhouse, a circular drive and fountain, a championship
hole with grandstands and a leaderboard, and a mini golf course with a windmill, castle and lighthouse), built
with the game's own Putt Putt voxel renderer (golf/putt/trail.js and golf/putt/hole3d.js). It is being used as
the new Run The Tour home screen, so it is shared, not moved: the golf home keeps it too.

Files:
- `scene.js` lays the club out as one scene from the trail's builders (see README.md for what is reused).
- `build.mjs` renders it headless from a served checkout and writes the stills. README.md has the run steps.
- `club-d.jpg` (1600x1000) and `club-p.jpg` (780x1688) are the renders. The PNGs are the same at full quality.
- `sky-*.png` and `scene-*.png` are the sky and the scene split, `windmill-sails-*.png` the turning sails.
- `layers.json` lists the scene's points (the fork, the windmill hub, the flags, the door, lamps and windows).
- `ui/` is the Golf UI's home screen prototype over it (signs planted in the grass), for reference only.

Notes for reuse:
- The build loads a copy of hole3d.js with one change: in fine mode a voxel is never smaller than 0.044 ft.
- The camera sits at 25 degrees, lower than a trail's 42, for a cinematic arrival.
- No real course names or brands anywhere.

This branch is a handoff only. It is not for merging.
