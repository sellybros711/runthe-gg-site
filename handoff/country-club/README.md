# Country club home picture (Run The Tour)

The home screen's country club at golden hour, drawn with the game's own Putt Putt renderer, so it is the same pixel
art as the trails and holes. The clubhouse is the hero: you come up the avenue, round the circular drive and its
fountain, to a columned porch. The left fork goes to the championship hole: a rolling fairway, a big green with its
flag, bunkers, a pond, two grandstands with a crowd, and a leaderboard. The right fork goes into the mini golf: the
windmill hole, carpet holes, two humpback bridges over a stream, a castle, a lighthouse, and string lights. The board
has no names or numbers. There are no real course names or brands anywhere.

## How it is made

`build.mjs` opens the live site's `/golf/` page headless. It evaluates a copy of `golf/putt/trail.js` that also exposes
its builders, then loads `scene.js` (the club laid out as one scene) and renders it with `RTT_PUTT_3D` (hole3d.js):
fine mode, the console fx pass (sun shadows, AO, rim light, grade). It then regrades to golden hour, paints the sky,
adds the glows and string lights, and writes the files. Nothing in the repo is changed.

Reused from the engine:

- the renderer itself, including the fx pass
- the trail's ground materials (`mats()`) and the `clubhouse` and `clubhouse~home` palettes
- `BUILD.broad` / `BUILD.pine` trees, `BUILD.lamp`, `BUILD.cluCart`, `BUILD.cluTerrace` and `BUILD.cluCars`
- `bushAt`, `box`, `gable`, `hash`, `vn` and `fbm`
- the clubhouse colours from `BUILD.cluClub`
- the lighthouse design from land.js's Seashell Shores

New pieces follow the same palettes: the grand clubhouse, the fountain, the grandstands, the leaderboard, the windmill,
the castle, the gate sign, and the carpet holes.

There are two deliberate departures from a trail:

- **The camera is at 25 degrees, not 42.** The owner asked for a lower, more cinematic arrival that does not read as
  the start of a Putt Putt trail.
- **The voxel size has a floor.** The harness loads hole3d.js with one change: in fine mode a voxel is never smaller
  than 0.044 ft. That is the game's own fine trail voxel. Without the floor, the closer zoom here would multiply the
  voxel count by up to 7x.

## Re-run

```
# the site must be served (the clean checkout is on :8097)
node build.mjs          # both pictures and layers.json, about 75 s
node build.mjs d        # desktop only, prints its layers
node build.mjs p        # phone only
HOST=http://localhost:8099 node build.mjs
```

Playwright is loaded from the global npm root, so no install is needed.

## Files

| file | what |
|---|---|
| club-d.png / club-d.jpg | desktop, 1600x1000 (0.05 ft a pixel, 1:1 art pixels), jpg at quality 78 |
| club-p.png / club-p.jpg | phone, 780x1688 (0.034 ft a pixel, a closer render of the same world) |
| club-d-nosails.png, club-p-nosails.png | the same pictures without the windmill sails, for animating them |
| sky-d.png, sky-p.png | the sky alone (gradient, clouds, far ridge, sun, birds), full frame |
| scene-d.png, scene-p.png | everything but the sky, transparent where the sky is (graded, glows and lights included, no sails) |
| windmill-sails-d.png, windmill-sails-p.png | the sails as a sprite (`windmill-sails.png` is the desktop one) |
| layers.json | every coordinate below, plus the birds and the horizon row |
| build.mjs, scene.js | the build |

## Coordinates ([x, y] pixels from the top left)

| point | desktop 1600x1000 | phone 780x1688 |
|---|---|---|
| fork, where the golfer stands | 800, 900 | 390, 1520 |
| windmill hub (sail pivot) | 1000, 603 | 684, 1083 |
| roof flag (middle of the cloth) | 828, 225 | 431, 527 |
| roof flagpole top | 800, 207 | 390, 502 |
| championship flag (cloth) | 608, 591 | 108, 1066 |
| championship cup | 584, 700 | 72, 1227 |
| clubhouse door (fanlight glow) | 800, 552 | 390, 1009 |
| porch lanterns | 762, 564 and 838, 564 | 334, 1026 and 446, 1026 |
| drive lamp (left) | 652, 557 | 172, 1016 |
| windows: left, right, cupola | 676, 431 / 924, 431 / 800, 334 | 208, 831 / 572, 831 / 390, 688 |
| lighthouse lamp | 1524, 478 | not in frame |
| leaderboard | 252, 561 | not in frame |
| horizon row | 325 | 674 |

**Sails sprite.** The sprite is 141x142 on desktop, top left at 930, 532, with the pivot at 70, 71 inside it. On the
phone it is 199x209, top left at 581, 979, pivot at 103, 104. The sails stand square to the camera, so they turn as a
flat 2D rotation about the pivot, with no squash. They are drawn at rest in club-d/-p. To animate them, draw the
`-nosails` picture and rotate the sprite over it.

## Layout notes and limits

- The top band stays calm: sky and clouds down to the tree line. The flag top is at about 21% of the desktop height
  and 30% of the phone.
- Desktop bottom centre (the middle 20% of the width, the bottom 30%) holds only the avenue, the fork and lawn. On the
  phone that zone reaches up to the drive: the fountain sits right at its top edge, behind where the golfer stands.
- The lower-left third is fairway, the pond and a tee. The lower-right third is flat carpet holes. Both are calm enough
  under glass.
- The phone is a closer render, not a crop. Its golf side is the green, the flag and a bunker at the left edge. The
  grandstands, the leaderboard, the castle and the lighthouse are desktop only.
- The engine's sun is where the game keeps it (upper left). Golden hour is a regrade plus the sky, not a relit scene.
  The sun disc in the sky sits behind the tree line.
- Glows, string lights and the sky are 2D paint over the render, not voxels.
- The flags and the fountain are static; only the sails are a separate layer.
