# BALANCE TARGETS (proposal) — and where the game is today

Produced by the bot harness in `tools/sim/` (`npm run sim`). Everything below marked
**MEASURED** came out of a real run (20-30 seeds per cell, 60 sim-fps, the real engine).
Everything marked **PROPOSED** is a design suggestion for Jace to accept, change or reject.

## How to read the numbers
- "Night N clear %" = of the careers that *reached* night N, how many survived to sunrise.
- Bots: **noob** (slow wobbly aim, never leads, no deliberate reloads, random shopping),
  **average** (decent aim, half-leads, sensible shopping), **pro** (perfect lead, reloads when calm,
  swaps guns, uses the boss weak point, buys damage/fire-rate first). Bots never walk: the guard
  stands still (movement is not modelled — see "Not measured").
- Fun proxy (0-100) is a smoke alarm, not a verdict: 50% weight tension (time wall is at 20-60%,
  full marks at 30% of the night), 30% kills/min (full marks at 40), 20% comebacks (full marks at 2/night).
  Constants live in `tools/sim/observer.mjs` (`FUN_PROXY`).

## MEASURED baseline (current game, 20 seeds/cell)
| Difficulty | noob avg nights cleared | average | pro | night-1 clear (all skills) |
|---|---|---|---|---|
| QUIET SHIFT | 1.55 | 1.85 | 2.00 | 100% |
| NIGHT SHIFT (default) | 1.00 | 1.00 | 1.00 | 100% |
| BLACK FRIDAY | 0.00 | 0.00 | 0.00 | **0%** |

- **Night 2 is a cliff on the default difficulty.** Pro clears night 1 with ~2% wall damage, then
  dies on night 2 in 20/20 careers. Night 2 adds +30 scalpers, +1 bullet of health each, and
  introduces BULK BUYER (128 hp) and LINE RUNNER. Pro kills ~56 of ~110 before the wall is gone.
- **Money is the bottleneck.** Night 1 pays ~350, night 2 ~360. That buys ~5 cheap upgrades by night 3.
  Handing bots 3000 cash per shop visit (drill mode) lifts pro to a mean of 2.75 nights and an 85% boss
  win rate — so the *fights* are winnable; the *economy* does not get you there.
- Skill barely matters on night 1 (noob and pro both clear 100% on NIGHT SHIFT) and then matters
  not at all because everyone hits the same wall. A good difficulty curve separates skill levels.
- **Black Friday is unwinnable at night 1** for every skill (wall 0.8x, 1.45x scalpers, 1.15x speed).
- Tension is rare: wall sits in the 20-60% band only 3-5% of the time (pro) because it goes from
  nearly full to broken fast. Wall damage per night is bimodal (0% or 100%), not a gradual squeeze.
- Idle time (nothing to shoot) 3-9%, panic time (crowd at machine or wall <25%) 7-20%.
- Fun proxy 32-43. Low everywhere, driven by the tension and comeback terms.
- Weapon share: **pistol 97-100% of shots** on normal economies — nobody can afford anything else.
  (Drill mode, pro: pistol 73%, uzi 24%, shotgun/grenades/railgun 1-2% each.)
- No softlocks, no thrown errors, no feature errors in 180 careers (all current feature files are stubs).

## GAME BUG found by the harness (needs an owner)
**The boss weak point cannot be hit from the side.** `src/entities/bullet.js` `hitTheBoss` tests
the weak-point box only on the frame a bullet first overlaps the boss's *body*. The weak point sits
~15 px inside the body, so bullets slower than ~900 px/s are consumed by the body's left edge first
and always count as armour hits. MEASURED: a pistol bullet aimed dead-centre on the open weak point
deals 0 weak-point damage (the window never fills, so the boss is never staggered); only a 3000 px/s
bullet registers. Suggested minimal fix: when the boss is winding up, count any body hit whose
`bullet.y` is inside the weak box's top..bottom as a weak-point hit (ignore x). Not changed here —
it is outside this task's files. Expect boss win rates to jump once fixed; re-run `npm run sim`.

## PROPOSED targets (NIGHT SHIFT = the default, "the job as advertised")
| Metric | Target | Today |
|---|---|---|
| Noob clears night 1 | **>= 60%** (aim ~70-80%) | 100% |
| Average clears night 1 / 2 / 3 | >= 90% / 75% / 55% | 100% / 0% / - |
| Pro clears nights 1, 2, 3 | **>= 95% each** (boss night 3 included) | 100% / 0% / - |
| Pro survives to night 6 / 10 | ~60% / <= 25% ("not forever") | 0% / 0% |
| Pro survives night 15 | <= 5% | 0% |
| Noob clears night 3 | <= 15% | 0% |
| Skill ladder (mean nights cleared) | noob ~1.5-2, average ~3-4, pro ~6-8 | 1 / 1 / 1 |
| Wall damage, cleared nights | pro 10-30%, avg 25-50%, noob 40-70% | 2% / 7% / 36% |
| Tension (wall in 20-60% band) | >= 15% of the night for average bots | 3-5% |
| Close calls (won with wall <15% or <=3 packs) | 15-30% of cleared nights, average bot | 0-35% (inconsistent) |
| Idle time (nothing to shoot) | <= 10% | 3-9% ok |
| Panic time | 10-25% | 7-20% ok |
| Boss (night 3) defeat rate | pro >= 80%, average ~50%, noob <= 15% | 0% (bug) |
| Weapon share of shots | pistol <= 60% for average/pro by night 4 | 97-100% |
| Economy | by end of night 3, an average bot can have bought ~1 weapon + 3-4 upgrades; cash left over < 1 night's pay | ~5 cheap upgrades by night 3 |
| Softlocks / thrown errors / feature errors | 0 | 0 |
| Fun proxy (average bot) | >= 55 | 36 |

Other difficulties (PROPOSED): QUIET SHIFT noob night-1 >= 90%, pro reaches night 8-10 on average.
BLACK FRIDAY noob night-1 >= 25%, pro night-1 >= 80%, pro survives night 3 <= 40%.

## Levers I tried (MEASURED what-ifs, 30 seeds, `--set path=value`)
Pro bot, NIGHT SHIFT, mean nights cleared (today = 1.00):
| Change | Pro mean nights cleared |
|---|---|
| `night.assaultGrowthPerNight` 30 -> 12 | 1.53 |
| `scalper.extraBulletsPerNight` 1 -> 0.5 | 1.23 |
| bulk buyer `healthScale` 3.2 -> 2.0 | 1.27 |
| pay doubled (`basePayPerNight` 80, `payPerScalperStopped` 6) | 1.13 |
| growth 12 + extraBullets 0.34 + bulk buyer 2.2 | 2.00 (average bot 2.00 too, noob 1.13) |
| above, plus boss armour 0.5 | pro night 3 still 0% clear — the boss fight is not the only problem |
Takeaways: no single number fixes it; night 2's hit-point spike (extra bullet + bulk buyer + 30 more
scalpers) and the thin economy compound. Night 3 (boss + crowd) is the next wall even after night 2
is flattened. Suggested order: (1) fix the weak-point bug, (2) soften the night-2 spike
(growth ~12-15/night, bulk buyer ~2.2x), (3) raise per-night income ~1.5x so a weapon is affordable
by night 3, (4) re-run, then retune until the table above is met. All of these are Jace's call.

## Not measured / caveats
- Bots never move the guard, so positioning, dodging and kiting are unmodelled.
- No bot targets heads; bots do not use `mines`/`turret` placement beyond buying them.
- "Comebacks" = a crowd reached the machine (2+ buyers) and was driven off, plus a small credit for
  drone repairs; it is a rough signal.
- Wall damage can exceed 100% on a failed night because drone repairs count as damage absorbed.
- Bot shopping orders were tuned by experiment on the current economy; if prices change, re-tune
  `SHOP_PRIORITY` in `tools/sim/flow.mjs` or bots will look worse than players.
- Results are deterministic for a given seed list (verified by running twice and diffing).
