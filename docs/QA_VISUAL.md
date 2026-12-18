# Visual QA report

Method: `tools/qa-scene.html` fast-forwards the real engine with a bot, then freezes on a moment; screenshots taken with
`node tools/browser.mjs shot out.png --page 'tools/qa-scene.html?...' --size 1152x648 --wait 15000` and read by eye.
Params: `scene=play|title|options|pause|shop|payslip|gameover|records|mutators|briefing|perks|dev|howto|loot|types|sunrise|realover`,
`night`, `seconds`, `seed`, `modifier` (blackFriday|blackout|restock|bargainBin|fog), `mut=tiny,bigheads,onepack,double`,
`mode=endless|daily`, `god=1` (invincible wall), `kit=1&crew=3&weapon=2..5`, `dump=1`.
Boss entrance was skipped on request (another agent owns it).

## Fixed (committed on this branch)
| # | Sev | Finding | Repro | Cause / fix |
|---|-----|---------|-------|-------------|
| 1 | blocker | Shop had 17 rows; the bottom ones, the item description and "ENTER - START NIGHT" ran off the screen. | `scene=shop&night=3` | `layout.js` single column. Now two columns when >13 rows (`getShopRowBox(index,count)`). |
| 2 | bad | Crowd ended up on the WRONG side of the wall: a dozen "attacking" shoppers standing past the machine (night 7, wall intact). | `night=7&seconds=40&seed=6&god=1` | `separateScalpers` shoves a wall-chewer left through the barricade. `updateScalpers` now clamps attackers to the wall's right side. |
| 3 | bad | Night-survived payslip: 11 lines overlapped "PRESS ANY KEY" and pushed "TONIGHT'S PAY" off the bottom. | `scene=sunrise&night=2&seconds=6&god=1` | Fixed spacing. Long slips now start higher and pack tighter (`drawNightSurvivedScreen`). |
| 4 | bad | Radio ticker bar sat on top of the WALL label/bar, the loot/combo HUD and the boss name. | any night 2+ | `events-art.js drawTicker` is now a 176px strip between wall panel and loot stack; long lines scroll. |
| 5 | bad | Title: "VENDING MACHINE" bottoms painted over by LAST STAND's outline (read "UENNTNG"). | `scene=title` | Draw order in `drawTitleLogo`. |
| 6 | bad | Combo tier popup ("UNSTOPPABLE!") and "PACK STOLEN!" cut off at screen edges. | `night=1&seconds=25` / `night=7` | Popups/floaters now clamped inside the screen (`loot-draw.js`, `enemy-revive.js`). |
| 7 | nit | Popups stacked on top of each other ("+$4" over "+$2", "PACK STOLEN!" over "PACK BACK!"). | `scene=loot&night=2` | `addPopup` / `addFloater` now stack upward. |
| 8 | nit | Shop row numbers 10-17 touched the item name. | shop | Name indent 21px for 2-digit rows. |

## Not fixed (for the owner)
| Sev | Finding | Repro | Likely cause |
|-----|---------|-------|--------------|
| bad | INSTRUCTIONS screen is out of date: no R reload, 1-5 weapons, Q/E/F tactics, shop, loot, combos. (Guide agent owns it.) | `scene=howto` | `drawInstructionsScreen` |
| bad | Boss: his HP bar/name and "100%" collide with the wall HUD; boss stands on the wall line. (Boss agent.) | `night=3&seconds=35&seed=3&god=1` | boss HUD layout |
| nit | Manager NPC walks along the barricade planks, drawn on top of the wall. | `night=2&mut=tiny` | events manager path |
| nit | Big centre popups (BLAZING!/LEGENDARY!, scale 2) cover the action over the wall. | `night=4&kit=1&weapon=5&modifier=restock` | tier popup scale/position |
| nit | Remaining scalpers keep standing in the aisle under the NIGHT SURVIVED payslip; achievement toasts cover the title. | `scene=sunrise` | no sunrise clean-up |
| nit | Perk draft: subtitle touches the cards; hovered card 3 wraps to 3 lines and touches "OWNED"; icons are placeholder letters. | `scene=perks&night=2` | perk-screen layout |
| nit | Records screen has no hint how to switch tabs; Options "tutorial hints OFF" is a settings default. | `scene=records` | meta-screens |
| nit | Pause menu text sits over a busy scene (veil only 78%). | `scene=pause&night=2` | `gameOverVeil` alpha |
| nit | Blackout: crew are nearly invisible. | `modifier=blackout&kit=1` | darkness radius |
| nit | `modes.summary` screen draws nothing when entered directly (needs run data); not reproduced in a real run. | `scene=summary&mode=endless` | unverified |

## Verified fine
Title, options, dev panel, mutators (tiny/bigheads/onepack/double visibly apply), briefing, perk draft, records, game over, all five modifiers,
endless HUD ("WAVE 2 ... NO SUNRISE"), crew/turret/drone/mines art, weapons 2-5 HUD, loot pickups, combo banner.
Not covered: daily-challenge leaderboard screen, gamepad UI, colourblind palette, sound.
