# For both screen agents (Run The Pub craft update, phase 2)

Read first, in this order: the repo's CLAUDE.md and bar/CLAUDE.md, then in this folder: spec.md (the design), after-hours.md (wins over spec.md), api.md (the rules' interface, wins on shapes), scene-api.md. bar/WHY.md when you touch something old.
You have your own worktree and branch, both from local/craft-join (rules 9 plus the small fixes, 414 unit tests green). Commit there. Do not push, open a pull request, or touch another worktree. The lead joins and ships.

## Laws
- Never an em dash or en dash, or an escape or entity that makes one. Anywhere.
- Player copy: short plain sentences a bar regular would say. Warm and funny, not clever for its own sake. Never: "rung", "originals", "craft" as a noun, "synergy". Any number comes from config or the rules, never typed.
- Do not change bar/sim.js, lab.js, config.js, bot.js or functions/_bar. If a rule is wrong or missing, tell the lead in your report. Do not work around it in the page.
- Every command you send is one the rules know. Ask the "why not" helper before you offer a button. A thing that cannot be done says why in a few words.
- 390x844 first, then 844x390 and 1440x900. Tap targets 44 px. Desktop text 15 px or more. Nothing under the notch or the home bar.
- It must feel smooth: nothing jumps, no empty frame, no layout shift, pressed states, eased in and out, reduced motion respected.
- New files load through bar/late.js. The start may not grow past 496 KB gz for a new pub and 531 KB for one with everything. Under 130 draw calls.
- Pubs saved on rules 8, and pubs with drinks made before this, still open and read well.
- No guide opens by itself. No real brands. Nothing in another game's folder.
- Do not edit bar/ while a browser check runs in your tree. Never pkill or killall by name.
- Cache versions: node scripts/rebump.mjs, then node scripts/check-cachebust.mjs --update, in the same commit. Never commit another game's files if rebump touches them.
- Tests: add to them, never weaken one. If the design made an old check untrue, change it to check the new truth just as hard, and say so.
- This machine is shared by four agents. Run at most two browser checks at once. Split slow checks into parts.
- Commit trailer, exactly:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01C1qwsGSXNfc8bBmU8indU8

## Report
Short. What a player sees, files, exact checks run and their results, every new player line, pictures at three sizes, what you are unsure of, what you did not run.
