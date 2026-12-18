# BALANCE TARGETS and where the game is today

## HUMAN-BOT PASS (latest, supersedes the older tables below)

The first bots (noob / average / pro) never walked, never looted, never used Q/E/F, never bought traps and
never chose perks. A real player does all of that, so tuning against them was misleading. This pass added two
**human-like bot tiers** in `tools/sim` and re-tuned against them.

- **human**: walks the guard to loot near him, aims at heads of armoured scalpers, swaps guns by situation,
  reloads in lulls, uses Q/E/F with sane triggers, buys traps/crew/upgrades, drafts perks by a noisy score.
- **expert**: same habits, clean decisions, scans the whole strip for loot, aims at every head, faster hands.
- Code: `human.mjs` (legs + abilities), `policy.mjs` (shop order + perk scoring), `brain.mjs` (head aim),
  `ablate.mjs` (feature / habit / shop / perk on-off experiments), `run.mjs` flags `--bot-off`, `--disable`,
  `--grant-perk`, `--shop-ban`, `--mode endless`. Crude bots are unchanged so old numbers stay comparable.
- Results below: 30 seeds per cell (seed base 5000), run on the merged `main` (boss changes already in).
  Raw: `tools/sim/reports/human-before.*` and `human-after.*`. Deterministic per seed.

### Skill ladder, mean nights cleared (before -> after)
| Difficulty | noob | average | pro | human | expert |
|---|---|---|---|---|---|
| QUIET SHIFT | 1.9 -> 1.6 | 4.4 -> 2.3 | 7.3 -> 2.9 | 19.8 -> 9.6 | 20.0 -> 10.8 |
| NIGHT SHIFT | 1.3 -> 1.2 | 2.1 -> 1.9 | 2.4 -> 2.0 | 11.4 -> 4.8 | 16.1 -> 6.8 |
| BLACK FRIDAY | 0.8 -> 1.1 | 1.3 -> 1.6 | 1.4 -> 1.7 | 6.9 -> 4.5 | 8.3 -> 4.7 |
(Crude bots ignore loot, which is ~40% of a looter's income, so they fall off at night 2-3 on every setting.
They are now a "never picks anything up" floor, not the target audience.)

### NIGHT SHIFT clear rate per night (of those who reached it), after
| Night | 1 | 2 | 3 (boss) | 4 | 5 | median nights |
|---|---|---|---|---|---|---|
| human | 100% | 100% | 93% | 64% | 61% | 4 |
| expert | 100% | 100% | 100% | 100% | 67% | 7 |
Survive-from-start: expert reaches night 7 / 10 / 15 in 53% / 20% / 3% (was 80% / 77% / 73%);
human 23% / 3% / 0% (was 63% / 43% / 40%). Targets met: human >=90% on nights 1-3, expert median 7,
"not forever". Boss defeat rate stays 93-98% for human/expert (the crude bots: pro 71%, average 15%).
Other difficulties, expert: QUIET median 11 (clearly easier); BLACK FRIDAY median 4, clears night 3 at 87%,
night 5 at 52%, reaches night 7 at 17% (hard but winnable).

### What the ablations said (expert, NIGHT SHIFT, 24 seeds, change in mean nights cleared)
- **Loot is the engine**: feature off -4.2 nights; a bot that never walks to loot -3.5; loot = 42-44% of income.
- **Abilities**: never using any -3.0 (F flash sale -1.3 / E -0.4 / Q ~0 for the expert; human: F -2.1, Q -1.8, E -1.6).
- **Perks feature off**: -2.2. **Tactics feature off**: -2.1. **Enemies (6 new types) off**: +3.8 (they add real difficulty).
- **Heads**: aiming at heads is worth ~0 now (the head bonus is only x1.1). Only riot plates need it. Design call, see below.
- **Shop**: damage upgrade is essential (-3.0); turret / hire / grenades mild; boots, ammo belt, mines and
  thumbtacks bought for ~nothing. Weapons are roughly break-even: free railgun +2.3, others +0.7-1.2.
- **Perks given free on night 1** (+nights): piercing +6.0..7.3, prime time +3..6, explosive kills +4.8 (before
  nerf), glass cannon +2.4..3.5, most others +1..3. Piercing stays the strongest perk after nerfs.

### Changes applied (all numbers, no logic)
- `night.assaultGrowthPerNight` 10 -> 12, `scalper.extraBulletsPerNight` 1 -> 1.15, `night.speedGrowthPerNight`
  0.05 -> 0.095: the earlier pass had flattened the curve for crude bots; looters snowballed to night 20.
- Difficulty presets: QUIET 0.65/0.85/1.35 -> 0.8/0.9/1.25 (scale of crowd / speed / wall); BLACK FRIDAY
  1.45/1.15/0.8 -> 1.2/1.08/0.95.
- Perks: HAIR TRIGGER was a trap (-5 nights: -15% damage broke the 3-shot kill) -> +25% fire rate, -5% damage.
  EXECUTIONER 20% -> 10%; EXPLOSIVE 25% -> 8% of kills, damage 14 -> 8; GLASS CANNON +60%/-35% wall -> +30%/-50%;
  PRIME TIME +30% -> +15% damage; HOLLOW POINTS 12% -> 10%; PIERCING 1 stack, now legendary-rarity.
- Weapons (so buying one is worth it): shotgun 220 -> 190, 30 -> 48 spare, dmg 8 -> 9; uzi 260 -> 220, 160 -> 240
  spare; grenades 300 -> 260, 6 -> 9 spare; railgun 420 -> 360, 12 -> 16 spare. Pistol share of shots 97% -> ~91%.
- Traps (were net-negative to buy): wet sign 25 -> 20 cash, stun 2.5 -> 4s, bigger radius, 1 bullet damage;
  barrel 60 -> 40 cash, 5 -> 8 bullets, radius 38 -> 44; thumbtacks 30 -> 20 cash, slow 6 -> 8s, radius 40 -> 46.
  Trip mines 160/+110 -> 120/+80 cash, damage 42 -> 55.

### Open problems for Jace (not changed: design calls or logic)
1. **PIERCING is still the strongest perk** by 2x. Fix is logic: pierced bodies should take less damage.
2. **Endless mode dies at wave 3-4 (about 2.5 minutes) for every bot**, expert included, before and after. No upgrades
   or perks exist there and scalper health grows a bullet per 40-second wave. Spawn-rate tuning moved it < 1 wave.
   Suggest slower health growth per wave or a perk pick every wave. Boss entrance not involved (dies before it matters).
3. **Headshots barely matter** (x1.1). Raise `headshotMultiplier` toward 1.5 if you want aiming to pay.
4. **Late economy is a snowball**: experts end with 800-1700 unspent cash and buy 8-11 of each trap; nothing to spend on
   after night ~8. More sinks (or higher max levels) would keep money meaningful.
5. Human bot nights 4-5 are a cliff (64% / 61%) after the night-3 boss drains the wall; fine for "hard", watch it.
6. Boots, ammo belt, mines: still near-worthless to the bots. Boots may be worth more to real looters than to bots.

### How to re-run
`npm run sim -- --skills human,expert --seeds 30 --max-nights 20` (per difficulty with `--difficulty nightshift`),
`node tools/sim/ablate.mjs --skill expert --groups habits,features,shop,weapons,perks --seeds 24`,
`npm run sim -- --mode endless --seeds 24`.

---
# Older material (crude bots only, before the human tiers)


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
