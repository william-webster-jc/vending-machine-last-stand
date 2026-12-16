# STUDIO BRIEF — Vending Machine Last Stand (sprint)

You are one of several agents sprinting on this game in your own git worktree. Read this fully.

## The game
Side-on 8-bit "last stand" in a dark Walmart-like store. A mall security guard defends a vending machine
full of trading-card booster packs from card scalpers. The barricade is the only health bar. A night is a
fixed 75s timer ending at sunrise; shop/economy between nights; 4 scalper types, boss THE RESELLER every
3rd night; 5 weapons; hired crew; barricade tech. Vanilla JS ES modules + Canvas, **no dependencies, no build step**.
Config tunables live in `src/config.js`. Engine (`src/game.js`) has no browser dependency and can run in Node.

## Art direction
DOOM x Plants-vs-Zombies. Dark store, hard silhouettes, olive-green marine-style guard, enemies readable by
silhouette and prop. Screen is 384x216 logical px, scaled by whole numbers.
**Collectible creatures ("GLIMMERBEASTS")**: monster-collector vibe in the spirit of the genre (like Palworld
vs. Pokemon: same appeal, clearly different designs). GO WILD: invent strange, funny, over-the-top original
creatures. HARD RULES: no real franchise characters, names, signature silhouettes or colour schemes, no red/white
capture-ball, no copying any real pack layout. See `src/critter-art.js`.

## Tooling (use it)
- `node tools/check.mjs` — must pass before you commit. Loads all modules, validates sprites, bot plays a night.
- `node tools/browser.mjs shot out.png [--page index.html] [--wait 2500]` — headless Chrome screenshot. LOOK at your art.
- `node tools/browser.mjs dom --page tools/render-check.html --wait 4000` — must print PASS.
- Sprites: `src/sprites.js` (ASCII-grid art, `defineSprite` / `drawSprite`, feet at x,y).
- Bots: `src/botinput.js` + `setInputOverride`; seeded RNG in `src/rng.js` (use `random()` for gameplay, never `Math.random`).
- Features: `src/features/registry.js` hooks (runHook/collectHook/reduceHook/firstHook); see existing call sites
  via `grep -rn "Hook(" src`. Per-feature state in `world.fx[id]` / `profile.fx[id]`; config in `CONFIG.features[id]`;
  full-screen feature screens via `screens` + `enterScreen`/`leaveScreen`/`queueScreens` in `src/game.js`.
  A feature that throws is isolated (see `featureErrors`) but must not.

## Rules
1. Work ONLY in your worktree/branch. Commit there. **Never push, never touch `main`, never edit the git remote.**
2. Stay inside your owned files (listed in your task). Need a change elsewhere? Make it minimal and say so in your report.
3. Plain, descriptive names; comments explain WHY; tunables in config; files under ~250 lines (split if bigger).
4. No new dependencies. No build step.
5. Verify by running things. Don't claim it works unless you ran it. Report what you did NOT verify.
6. Final report (<=250 words): what you built, files touched, how you verified, known issues, ideas for others.
