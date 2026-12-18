// =============================================================================
// loot-state.js — tonight's loot bookkeeping, plus the combo meter rules.
// Everything lives in world.fx.loot, so a new night starts clean automatically.
// =============================================================================

import { CONFIG } from '../config.js';
import { addShake } from '../juice.js';
import { playMenuConfirm } from '../audio.js';

export const cfg = () => CONFIG.features.loot;

export function lootState(world) {
  const s = world.fx.loot;
  if (!s.ready) {
    Object.assign(s, {
      ready: true,
      pickups: [],
      popups: [],
      cashBanked: 0,        // cash picked up tonight, paid at sunrise
      comboBanked: 0,       // combo rewards, paid at sunrise
      cards: { common: 0, rare: 0, holo: 0 },
      combo: { count: 0, timer: 0, tier: 0, best: 0, flash: 0, flushed: false },
      effects: { rapid: 0, shield: 0, slowmo: 0 },
      slowApplied: false,
      lastWallHealth: null,
      lastBossSpot: null,
      stats: { dropped: 0, collected: 0, expired: 0 },
    });
  }
  return s;
}

export function addPopup(world, x, y, text, color = '#ffffff', scale = 1) {
  const s = lootState(world);
  // Several things often pop at once (a kill, a card, a power-up). Stack them
  // upward instead of printing text on top of text.
  const lineHeight = 8 * scale;
  for (let tries = 0; tries < 4; tries++) {
    const clash = s.popups.some((p) => p.age < 0.6 && Math.abs(p.x - x) < 50 && Math.abs((p.y - p.age * 22) - y) < lineHeight);
    if (!clash) break;
    y -= lineHeight;
  }
  s.popups.push({ x, y, text, color, scale, age: 0 });
  if (s.popups.length > 14) s.popups.shift();
}

export function tierForKills(kills) {
  const tiers = cfg().comboTiers;
  let tier = 0;
  for (let i = 0; i < tiers.length; i++) if (kills >= tiers[i].kills) tier = i + 1;
  return tier;
}

// The cash multiplier for the current streak.
export function cashMultiplier(world) {
  const list = cfg().cashMultiplierByTier;
  const tier = lootState(world).combo.tier;
  return list[Math.min(tier, list.length - 1)];
}

// Called on every kill. Returns true if this kill pushed the streak up a tier.
export function registerKill(world, scalper, onTierReward) {
  const { combo } = lootState(world);
  combo.count += 1;
  combo.timer = cfg().comboWindowSeconds;
  combo.best = Math.max(combo.best, combo.count);

  const newTier = tierForKills(combo.count);
  if (newTier > combo.tier) {
    combo.tier = newTier;
    combo.flash = 1;
    const tier = cfg().comboTiers[newTier - 1];
    lootState(world).comboBanked += tier.tierUpCash;
    addPopup(world, scalper.x, scalper.y - scalper.height - 6, tier.name, tier.color);  // small: the big name is in the HUD already
    addPopup(world, scalper.x, scalper.y - scalper.height + 8, `+$${tier.tierUpCash}`, '#ffffff');
    addShake(world, 2.5 + newTier);
    playMenuConfirm();
    if (tier.grantsPowerup) onTierReward(world, scalper);
    return true;
  }
  return false;
}

// A streak ending pays out for how long it was.
function breakCombo(world) {
  const s = lootState(world);
  const { combo } = s;
  if (combo.count >= cfg().comboTiers[0].kills) {
    const counted = Math.min(combo.count, cfg().comboPayoutKillCap);
    const payout = Math.round(counted * combo.tier * cfg().comboBreakCashPerKillPerTier);
    s.comboBanked += payout;
    addPopup(world, CONFIG.screen.width / 2, 60, `COMBO x${combo.count}  +$${payout}`, '#ffd94a');
  }
  combo.count = 0;
  combo.tier = 0;
  combo.timer = 0;
}

export function updateCombo(world, dt) {
  const { combo } = lootState(world);
  combo.flash = Math.max(0, combo.flash - dt * 2.5);
  if (combo.count === 0) return;
  combo.timer -= dt;
  if (combo.timer <= 0) breakCombo(world);
}

// At sunrise a live streak must still be paid: flush it exactly once.
export function flushCombo(world) {
  const { combo } = lootState(world);
  if (combo.flushed) return;
  combo.flushed = true;
  if (combo.count > 0) breakCombo(world);
}

export function updatePopups(world, dt) {
  const s = lootState(world);
  for (const p of s.popups) p.age += dt;
  s.popups = s.popups.filter((p) => p.age < cfg().popupSeconds);
}
