// =============================================================================
// modes-mutators.js — the MUTATORS: silly rule-bends you can switch on.
//
//   TINY SCALPERS   everyone shrinks. Smaller targets, same appetite.
//   BIG HEADS       heads balloon, and so do the headshot targets.
//   ONE PACK LEFT   the machine starts every night with a single pack.
//   DOUBLE SPEED    scalpers move twice as fast.
//
// Each one adds a score bonus (set in the feature config), so playing on hard
// mode is rewarded on the leaderboards.
// =============================================================================

import { modesConfig, isMutatorOn } from './modes-run.js';

export function applyToNewNight(world) {
  if (isMutatorOn('onepack')) {
    world.machine.packsRemaining = modesConfig().tuning.onePackCount;
  }
}

export function applyToNewScalper(scalper) {
  const tuning = modesConfig().tuning;

  if (isMutatorOn('tiny')) {
    scalper.width = Math.max(5, Math.round(scalper.width * tuning.tinyFactor));
    scalper.height = Math.max(8, Math.round(scalper.height * tuning.tinyFactor));
    scalper.sizeScale *= tuning.tinyFactor;
  }
  if (isMutatorOn('bigheads')) {
    scalper.headScale = tuning.bigHeadScale;
  }
  if (isMutatorOn('double')) {
    scalper.speed *= tuning.doubleSpeedFactor;
  }
}

// Make heads look as big as their hitbox now is, by copying the head region
// of what has already been drawn and pasting it back larger. This is a
// browser-only effect (it needs a real canvas), so it quietly does nothing
// anywhere else.
export function drawBigHeads(ctx, world) {
  if (!isMutatorOn('bigheads') || !ctx.canvas || typeof ctx.getTransform !== 'function') return;

  const shift = ctx.getTransform();
  for (const scalper of world.scalpers) {
    const scale = scalper.headScale || 1;
    if (scale <= 1) continue;

    const sourceWidth = Math.round(scalper.width * 0.7);
    const sourceHeight = Math.round(scalper.height * 0.36);
    const sourceX = Math.round(scalper.x - sourceWidth / 2);
    const sourceY = Math.round(scalper.y - scalper.height);

    const destWidth = Math.round(sourceWidth * scale);
    const destHeight = Math.round(sourceHeight * scale);
    const destX = Math.round(scalper.x - destWidth / 2);
    // Anchored at the neck, so the head grows UP rather than into the chest.
    const destY = sourceY + sourceHeight - destHeight;

    try {
      ctx.drawImage(
        ctx.canvas,
        sourceX + shift.e, sourceY + shift.f, sourceWidth, sourceHeight,
        destX, destY, destWidth, destHeight,
      );
    } catch {
      return; // off-screen sources can throw in some browsers; skip the frame
    }
  }
}
