# QA_LOGIC — rules and logic audit (LOGIC-QA)

Scope: rules, economy, cross-feature contradictions, screen flows. Method: read the code, then
break it with bots that run the real engine in Node (`tools/sim/qa-*.mjs`). Boss entrance, music
and the in-game guide were left to their owners.

Run it yourself (all seeded, all in `tools/sim/`):

| Command | What it does |
|---|---|
| `node tools/sim/qa-regress.mjs` | One line per bug below that was fixed. FAIL means it came back. ~5 s. |
| `node tools/sim/qa-fuzz.mjs` | 200 careers x 420 sim-s of random keys/clicks over every screen, drawing every 25 frames, asserting no throw / NaN / negative cash / stuck screen. ~2 min. `--careers 30` for quick. |
| `node tools/sim/qa-adversarial.mjs` | TURTLE, SPAMMER, EXPLOITER (and rich variants) vs a pro baseline. |
| `node tools/sim/qa-soak.mjs` | 20-night standard run + 1200 s endless run: array growth, heap, ms per sim-second. |
| `npm run qa` | regress + quick fuzz + soak. |

`node tools/check.mjs` and `npm run sim -- --quick` pass. Fixed findings were confirmed by running
the regression script against the pre-fix code (9 of its 12 checks fail there; the 3 that pass are the "still correct" and "no history leak" controls).

## Findings

Severity: HIGH breaks the game's intent, MED visibly wrong or exploitable, LOW rare/cosmetic.

### Fixed

| ID | Sev | Finding | Repro | Root cause and fix |
|---|---|---|---|---|
| LQA-01 | HIGH | **Daily challenge is not "the same game for everyone".** Event schedule, night modifier and trap spots differed per player, and the crowd diverged after the first scalper. | `qa-regress` LQA-01 (daily 2026-12-17, pro vs noob) | (a) `modes` reseeded in `onWorldCreate`, AFTER events/tactics had already rolled dice. New hook `beforeWorldCreate` (called first in `world.js createWorld`) does the seeding. (b) Every shot's spread, loot roll and spawn shared one dice stream, so firing more shifted every later spawn. `rng.js` gains `runInStream(name, fn)`; `spawnScalper` and the perk draft use their own streams. Loot drops still depend on what you kill (by design). |
| LQA-02 | MED | **Stun / thumbtacks heal the wall** whenever the clock is slowed (fog, blackout, slow-mo, ALARM): refund used full `dt`, the wall was chewed at `dt * enemyTimeScale`. Under ALARM a stunned chewer healed the wall 20 hp/s. | LQA-02 | `tactics-effects.js refundDamage` now multiplies by `world.enemyTimeScale`. |
| LQA-03 | MED | **Wall shield did not stop the blow that breaks the wall.** It undid damage after the fact, but the wall was already flagged broken, so the lethal hit (and a ram's 30-damage slam at low health) went through. | LQA-03 | New `barricadeDamage` reduce-hook in `barricade.js damageBarricade` (the single damage funnel); `loot.js` returns 0 while shield is up. The old undo stays as a fallback. |
| LQA-04 | MED | **Repair kit on a smashed wall** left health 40 but `isBroken` true (found by fuzz, seed 9143). Core rule (tech.js): a smashed wall stays down till morning. | LQA-04 | `loot-drops.js`: a kit grabbed on a broken wall shows WALL IS DOWN and heals nothing. QUICK REPAIR (E) remains the way to revive a wall. |
| LQA-05 | MED | **Tutorial replay crashes every frame** (Options -> replay mid-night 1) and `featureErrors` grew without limit (fuzz seed 9011). | LQA-05 | `ui-tutorial.js` rebuilds the tutorial when it already finished; `registry.js` caps recorded errors at 500. |
| LQA-06 | MED | **Cheats laundered into records.** Dev mode on -> cheat -> dev mode off (Options from pause) -> achievements, kills and high score counted. | LQA-06 | `meta.js` remembers dev mode was on during this career (`cheatedThisCareer`), reset on new career. |
| LQA-07 | LOW | **Controls screen trap**: after "PRESS A KEY...", mouse/controller players could not leave (fuzz seed 9001). | LQA-07 | A click cancels the wait (`input.js cancelKeyCapture`). |
| LQA-08 | LOW | **Sunrise lost to a same-frame pack purchase.** `updateNight` set NIGHT_SURVIVED, then the rest of the frame let `updateMachine` flip it to GAME_OVER (survived hooks fired AND failed hooks fired). | LQA-09 | `game.js updatePlaying` returns right after `updateNight` if the night ended. |
| LQA-09 | LOW | **Dev "invincible wall" outlived dev mode** (could never be switched off again). | LQA-10 | `game.js`: turning dev mode OFF clears it. |
| LQA-10 | LOW | **Enemy puffs/floaters aged inside draw** (`dt = 1/60` per draw): expire 2.4x faster at 144 Hz, never clear when paused/headless. | code | Aging moved to `enemy-revive.js updateEffects`, called from the enemies `onUpdate`. |
| (test) | - | `tools/loot-check.mjs` slow-mo check failed on seeds whose night had BLACKOUT/FOG (they also slow the crowd). | `node tools/loot-check.mjs` | Test switches the night modifier off first. |

### Not fixed (owner decision or too risky for a QA pass)

| ID | Sev | Finding | Recommendation |
|---|---|---|---|
| LQA-11 | MED | **Endless freezes the night clock at 35%**, so progress-driven features degrade: at most ONE mid-night event per run, firing in the first second or never (6 seeds: 3 fired at start, 3 never); no modifiers (rolled once for day 1); music intensity and sky are static. Repro: `probe` = 100 s of endless over seeds 1-6. | Give endless its own clock: events/music read `world.fx.modes.endless.seconds` (e.g. progress = (seconds mod 60)/60) and re-roll the schedule each wave. `music*` is owned elsewhere. |
| LQA-12 | MED | **After dying in Endless or Daily, "new career" starts a STANDARD run** (`takeRequestedMode` is consumed once). Retry silently changes mode. | In `modes.js postRunScreens`, call `requestMode(run.mode)` to retry the same mode, or return to title. Needs a design call. |
| LQA-13 | LOW | **Medic revives re-fire kill hooks** (combo +1, loot roll, MIDAS $3, meta kill count) on the second death, though `scalpersStopped` is decremented so base pay is correct. Max one extra kill per scalper. | Skip loot/perks/meta kill hooks when `scalper.fx.enemies.revived`. |
| LQA-14 | LOW | **MINI SCALPER clumps spawn outside the assault budget**: nights promise 75/95/125 and deliver 87/109/143 bodies (+14-16%); the "incoming" number is wrong and kids are paid 3 each. | Count friends in `scalpersSpawnedTonight`, or lower kid `spawnWeight`. Balance call. |
| LQA-15 | LOW | **Slowing effects do not slow pack buying** (fog, blackout, slow-mo, wet floor change walking only; ALARM compensates with a refund hack). Edge: ALARM pressed with `purchaseProgress` within one frame of 1 still loses that pack. | Design call: scale `updateMachine`'s dt by `enemyTimeScale` and delete the refund code. |
| LQA-16 | LOW | **`enemyTimeScale` is a shared variable that features "min" then "reset to 1"**. Works today only because every writer re-applies each frame; the first feature that sets it once will be wiped by another's reset. | Replace with `world.timeScaleSources` and compute the minimum once per frame in `game.js`. |
| LQA-17 | LOW | **BIG HEADS mutator gives +10% score while making the game easier.** | Set its `scoreBonus` to 0 or negative. |
| LQA-18 | LOW | **Perk draft offers dead picks**: crew perks (COFFEE RUN, VETERAN CREW, UNION REP) with no crew; BOUNTY HUNTER before armored scalpers exist (night 3). | `canOffer`: require `profile.hiredGuards > 0` for crew perks. |
| LQA-19 | LOW | **Crew, turrets and mines ignore THE RESELLER** (only `world.scalpers` is searched), so the crew idles during the boss fight. May be intended (weak-point mechanic). | Confirm intent; if not, add the boss to `findNearest*`. |
| LQA-20 | INFO | "PLAY 5 DAILY CHALLENGES" needs 5 different calendar days (a board is opened once per date). | Reword the description. |

## What the adversarial bots found (20 seeds each, NIGHT SHIFT, up to 8 nights)

| Strategy | Mean nights | Verdict |
|---|---|---|
| Pro baseline (no starting cash) | 1.95 | The known night-2 cliff (see BALANCE_TARGETS). |
| TURTLE (never shoots, repair only) | 0.00, 0% clear night 1 | Standing still loses on night 1, as intended. |
| TURTLE + crew + tech (starts poor) | 0.00 | Cannot earn the money to buy anything. |
| IDLE-RICH (3000 start + 600/shop, never shoots, crew/turret/drone/mines) | 1.85 | Automation alone does NOT carry the game. A shooting pro with the same money reaches 7.05 nights. |
| SPAMMER (Q/E/F every frame, also in menus/paused) | 2.15 | Cooldowns hold (uses per career 8.9/8.8/6.2 = about 3 per night each, first use at t=0, none in menus). ALARM freezes the crowd 8% of the night. No NaN, no errors. |
| SPAMMER + never shoots | 0.00 | Abilities cannot replace shooting. |
| EXPLOITER (best perks, smart abilities, combos) | 2.30 | Within noise of baseline. Shield is up 7-13% of the night and slow-mo 6-12%, so shield+repair invincibility is not reachable. |

Money: a shooting pro earns about 480-700 per night (kills 205-215, combo bonus about 140, loot about 55,
packs 70, base 40-70). Combos and loot add roughly 30-55% on top of the 350/night BALANCE_TARGETS assumed.
Combo cash is bounded by kills (each tier-up pays once per streak, break payout capped at 40 kills), so there is no infinite combo.

## Checked and clean

- About 650 fuzzed careers (3 seed ranges, 25% in dev mode, all three difficulties, all modes): no throw in update or draw, no NaN/Infinity (pistol reserves are deliberately Infinity), no negative cash, wall always within 0..max, `enemyTimeScale` always in 0..1, every screen reachable and escapable (15 states visited).
- Soak: 20 nights and 1200 s of endless. Largest arrays: particles 379, scalpers 63, corpses 33, pickups 24. Heap +14 MB / +1.3 MB. 0.8 and 1.75 ms of sim per sim-second (a 60 fps frame budget is 16 ms; drawing not measured here).
- Career isolation: a career played after another (including a rich 6-night career that died) is identical to one played first (LQA-08).
- Scalper types: every type spawns from its `firstNight` on and not before (600 rolls per day, nights 1-12).
- Pack thief never takes the last pack; a thief carrying a pack drops it back when killed.
- Math.random / Date.now in gameplay: only cosmetic (damage-number jitter, blink timers) and the unseeded first dice state.
- Pause: nothing ticks while paused (cooldowns, events, loot timers all run in `onUpdate`, which only runs while playing).

## Not verified

Real-browser behaviour (keyboard capture, canvas, audio, fps with drawing), the boss fight (owned elsewhere), music, the in-game guide, gamepad input.
Daily is reproducible for schedule, modifier, traps, crowd and perk offers; loot drops and critical hits depend on what you shoot and still differ per player.
