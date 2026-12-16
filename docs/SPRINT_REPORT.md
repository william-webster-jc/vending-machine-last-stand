# Sprint report — branch `sprint/ship-it`

## What was built (12 agents, parallel, each in its own copy of the repo)
- **Foundation (me):** the engine (`src/game.js`) now runs without a browser so bots can play the real game;
  a plug-in "feature" system; an ASCII pixel-art system (`src/sprites.js`); seeded randomness; health-check tools.
- **Art:** new guard, 4 crew types, 5 held weapons, weapon icons, DOOM-style title; 4 scalper types + THE RESELLER
  with walk/attack/death animations; new vending machine, pallet barricade, turret/mines/drone; 28 original
  collectible creatures (GLIMMERBEASTS) on cards and foil packs.
- **Features:** loot + combo meter; roguelike perk draft (30 perks); night modifiers + briefings + mid-night events
  + radio chatter; 6 new scalper types; abilities (Q alarm, E repair, F flash sale) + shop traps; saves, 29
  achievements, high scores, outfits; daily challenge, endless mode, mutators; procedural chiptune music + 15 SFX;
  gamepad, key remapping, colorblind/reduced-flash options, tutorial, HUD polish.
- **QA:** a bot harness (`npm run sim`) with noob/average/pro bots.

## What the bots found and what was fixed
- Boss weak point could not be hit by normal bullets (real bug) -> fixed; pro bots now beat the boss ~70%.
- Night 2 was a cliff (everyone died) -> assault growth/pressure/speed tuned down in `src/config.js`.
- Feature-registry import-order fragility -> made order-independent.
- Debug text was drawn over the machine -> off by default.
- ~810 careers soaked: 0 softlocks, 0 thrown errors, 0 feature errors.

## NOT verified by anything (needs a human)
Real keyboard/mouse feel, whether music/sound is any good, gamepad on real hardware, whether it's FUN,
and whether the art reads well at full size. Bots never move the guard, never use abilities or perks.

## How to check health
`node tools/check.mjs` (everything loads, a bot plays a night) · `npm run sim -- --quick` (bot gate)
