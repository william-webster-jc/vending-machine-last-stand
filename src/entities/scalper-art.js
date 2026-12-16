// =============================================================================
// scalper-art.js — picks the right picture of a scalper for what it's doing.
//
// The pictures themselves live in one file per type (so each stays small and
// one artist can own one scalper):
//   scalper-shopper-art.js  "Hoodie Hustler"   lean, hood, phone, tote bag
//   scalper-bulk-art.js     "Trolley Titan"    giant, tower of cases on a trolley
//   scalper-runner-art.js   "Camp-Out Sprinter" tiny, sprinting, backwards cap
//   scalper-riot-art.js     "Shield Wall Sally" tall shield, steel body, bare head
//
// THE RULE: at this size a SILHOUETTE reads across a busy room long before a
// colour does. A round blob with a tower is the Titan, a thin slab is Sally, a
// tiny leaning figure is the Sprinter, a hood with a lumpy bag is a Hustler.
//
// Each sprite has frames: walk0-3 (a looping cycle), attack0/1 (tearing at the
// wall), and a separate '-die' sprite for the fall (see corpses.js).
// =============================================================================

import { drawSprite, hasSprite } from '../sprites.js';
import { drawFootShadow, drawHealthBar } from '../pixel.js';
import { SCALPER_STATE } from './scalper.js';
import { settings } from '../settings.js';
import './scalper-shopper-art.js';
import './scalper-bulk-art.js';
import './scalper-runner-art.js';
import './scalper-riot-art.js';

const WALK_FRAMES = ['walk0', 'walk1', 'walk2', 'walk3'];

// Which frame to show right now.
export function chooseScalperFrame(scalper) {
  const step = Math.floor(scalper.walkCycle);

  switch (scalper.state) {
    case SCALPER_STATE.ATTACKING_BARRICADE:
      // walkCycle keeps ticking while they chew, so this alternates
      // wind-up / strike on the beat.
      return step % 2 === 0 ? 'attack0' : 'attack1';
    case SCALPER_STATE.AT_MACHINE:
      // Standing at the glass, swaying impatiently.
      return step % 2 === 0 ? 'walk0' : 'walk1';
    default:
      return WALK_FRAMES[((step % 4) + 4) % 4];
  }
}

export function drawScalper(ctx, scalper) {
  const spriteId = `scalper-${scalper.typeId}`;
  if (!hasSprite(spriteId)) return;

  drawFootShadow(ctx, scalper.x, scalper.y, Math.round(scalper.height * 0.4));

  // Art faces left (the way they march). Walking back to the right, to
  // round the machine, mirrors it.
  const goingRight = scalper.state === SCALPER_STATE.HEADING_FOR_MACHINE
    && scalper.machineTarget && scalper.machineTarget.x > scalper.x + 1;

  drawSprite(ctx, spriteId, chooseScalperFrame(scalper), scalper.x, scalper.y, {
    flip: Boolean(goingRight),
    // A hit flashes the whole figure white: the clearest answer to "did that
    // connect?", and the only answer on armoured ones.
    flash: scalper.hitFlash > 0,
  });

  drawScalperHealthBar(ctx, scalper);
}

// Health bars are drawn outside the sprite, because they shouldn't scale with
// the body — a Bulk Buyer's bar being longer would read as "more health left".
export function drawScalperHealthBar(ctx, scalper) {
  if (!settings.showScalperHealth) return;

  const barWidth = 16;
  const barHeight = 2;
  const x = Math.round(scalper.x - barWidth / 2);
  const y = Math.round(scalper.y - scalper.height) - 5;

  drawHealthBar(ctx, x, y, barWidth, barHeight, scalper.health / scalper.maxHealth);
}
