// =============================================================================
// guide-content-b.js — guide pages 5-7: loot and combos, abilities and traps
// (plus barricade tech), and perks.
// Numbers are read live from CONFIG and the features' own data files.
// =============================================================================

import { CONFIG } from '../config.js';
import { featureConfig } from './registry.js';
import { PERKS, PERK_BY_ID, RARITIES, SYNERGIES } from './perk-data.js';
import { percent, money, plain } from './guide-text.js';

// -----------------------------------------------------------------------------
// 5. LOOT AND COMBO
// -----------------------------------------------------------------------------

function share(weights, key) {
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  return percent(weights[key] / total);
}

export function lootSection() {
  const loot = featureConfig('loot');
  const odds = loot.kindWeights;
  const cash = loot.cashValues;
  const power = loot.powerups;
  const tiers = loot.comboTiers;
  const multipliers = loot.cashMultiplierByTier;

  const blocks = [
    { kind: 'head', text: 'DROPS' },
    { kind: 'text', text: `A DEAD SCALPER DROPS LOOT ${percent(loot.dropChance.shopper)} OF THE TIME (${percent(loot.dropChance.default)} FOR MOST SPECIAL TYPES). BULK BUYERS ALWAYS DROP, PLUS ONE EXTRA. EACH COMBO TIER ADDS ${percent(loot.dropChancePerComboTier)}.` },
    { kind: 'text', text: `LOOT FLIES OVER THE WALL TO YOUR SIDE. WALK OVER IT. IT VANISHES AFTER ${loot.pickupLifeSeconds}S, BLINKING AT THE END. CLOSE ONES SLIDE TO YOU.` },
    { kind: 'gap' },
    { kind: 'item', name: 'CASH', text: `${share(odds, 'cash')} OF DROPS. ${money(Math.min(...cash))} TO ${money(Math.max(...cash))}, TIMES YOUR COMBO. PAID AT SUNRISE, IF YOU SURVIVE.` },
    { kind: 'item', name: 'CARD', text: `${share(odds, 'card')}. COMMON ${money(loot.cardValues.common)}, RARE ${money(loot.cardValues.rare)}, HOLO ${money(loot.cardValues.holo)}. ONE OF EACH IS A COMPLETE SET: +${money(loot.completeSetBonus)}.` },
    { kind: 'item', name: 'AMMO', text: `${share(odds, 'ammo')}. ${plain(loot.ammoMagazinesGranted)} MAGAZINES FOR YOUR GUN. THE PISTOL JUST GETS A FULL MAG.` },
    { kind: 'item', name: 'REPAIR', text: `${share(odds, 'repair')}. WALL +${percent(loot.repairFractionOfWall)}. ONLY DROPS WHILE THE WALL IS BELOW ${percent(loot.repairOnlyBelowHealth)} AND STANDING.` },
    { kind: 'item', name: 'POWER', text: `${share(odds, 'powerup')}. ONE OF THREE, BELOW.` },
    { kind: 'item', name: 'RAPID', text: `${power.rapid.seconds}S. YOU FIRE ${plain(power.rapid.fireRateMultiplier)}X FASTER.`, nameColor: 'good' },
    { kind: 'item', name: 'SHIELD', text: `${power.shield.seconds}S. THE WALL TAKES NO DAMAGE.`, nameColor: 'good' },
    { kind: 'item', name: 'SLOW-MO', text: `${power.slowmo.seconds}S. SCALPERS MOVE AT ${percent(power.slowmo.enemySpeedScale)} SPEED.`, nameColor: 'good' },
    { kind: 'gap' },
    { kind: 'head', text: 'COMBO' },
    { kind: 'text', text: `KILL AGAIN WITHIN ${plain(loot.comboWindowSeconds)}S TO KEEP A STREAK ALIVE. TIERS PAY CASH THE MOMENT YOU REACH THEM:` },
  ];

  tiers.forEach((tier, index) => {
    blocks.push({
      kind: 'item',
      name: tier.name,
      nameColor: 'good',
      text: `${tier.kills} KILLS. +${money(tier.tierUpCash)}${tier.grantsPowerup ? ' AND A FREE POWER-UP' : ''}. CASH LOOT X${plain(multipliers[index + 1])}.`,
    });
  });

  blocks.push({
    kind: 'text',
    text: `WHEN A STREAK ENDS IT PAYS ${money(plain(loot.comboBreakCashPerKillPerTier))} PER KILL PER TIER (UP TO ${loot.comboPayoutKillCap} KILLS). A STREAK STILL RUNNING AT SUNRISE IS PAID TOO.`,
  });
  return { title: 'LOOT AND COMBO', nameColumn: 13, blocks };
}

// -----------------------------------------------------------------------------
// 6. ABILITIES, TRAPS AND TECH
// -----------------------------------------------------------------------------

export function abilitiesSection() {
  const tactics = featureConfig('tactics');
  const { q, e, f } = tactics.abilities;
  const traps = tactics.traps;
  const bullet = CONFIG.bullet.damage;

  const blocks = [
    { kind: 'head', text: 'ABILITIES (FREE, ON A COOLDOWN)' },
    { kind: 'item', name: `Q ${q.name}`, text: [`FREEZES EVERY SCALPER FOR ${q.stunSeconds}S. THE BOSS KEEPS MOVING. ${q.cooldownSeconds}S COOLDOWN.`] },
    { kind: 'item', name: `E ${e.name}`, text: [`HEALS ${percent(e.healFraction)} OF THE WALL, EVEN A BROKEN ONE. ${e.cooldownSeconds}S COOLDOWN.`] },
    { kind: 'item', name: `F ${f.name}`, text: [`A PA CALL PULLS NEARBY SCALPERS TO YOUR CROSSHAIR FOR ${f.lureSeconds}S, THEN A SALE SIGN CRASHES THERE FOR ${f.damageInBullets * bullet} DAMAGE IN A ${f.blastRadius} PX BLAST. ${f.cooldownSeconds}S COOLDOWN.`] },
    { kind: 'text', text: 'COOLDOWNS ONLY TICK WHILE YOU ARE PLAYING A NIGHT.', color: 'dim' },
    { kind: 'gap' },
    { kind: 'head', text: 'TRAPS (BUY IN THE SHOP)' },
    { kind: 'text', text: `UP TO ${tactics.maxStockPerTrap} OF EACH. THEY ARE LAID ACROSS THE FLOOR AT THE START OF EVERY NIGHT, GO OFF ONCE WHEN A SCALPER STEPS ON THEM, AND ARE USED UP. UNTOUCHED ONES CARRY OVER.` },
    { kind: 'item', name: traps.wet.name, text: `${money(traps.wet.cost)}. STUNS A ${traps.wet.effectRadius} PX AREA FOR ${traps.wet.stunSeconds}S.` },
    { kind: 'item', name: traps.barrel.name, text: `${money(traps.barrel.cost)}. BLOWS UP ${plain(traps.barrel.fuseSeconds)}S AFTER A STEP: ${traps.barrel.damageInBullets * bullet} DAMAGE IN ${traps.barrel.effectRadius} PX.` },
    { kind: 'item', name: traps.tacks.name, text: `${money(traps.tacks.cost)}. A ${traps.tacks.effectRadius} PX AREA MOVES AT ${percent(tactics.tacks.slowFactor)} SPEED FOR ${traps.tacks.slowSeconds}S.` },
    { kind: 'gap' },
    { kind: 'head', text: 'BARRICADE TECH (BUY ONCE, NO WAGES)' },
  ];

  const tech = CONFIG.tech;
  blocks.push({ kind: 'item', name: tech.turret.name, text: `${money(tech.turret.baseCost)}, +${money(tech.turret.costGrowth)} PER LEVEL (MAX ${tech.turret.maxLevel}). EACH LEVEL ADDS A GUN ON THE WALL: ${tech.turret.damage} DAMAGE EVERY ${plain(tech.turret.fireIntervalSeconds)}S.` });
  blocks.push({ kind: 'item', name: tech.mines.name, text: `${money(tech.mines.baseCost)}, +${money(tech.mines.costGrowth)} PER LEVEL (MAX ${tech.mines.maxLevel}). ${tech.mines.perLevel} MINES PER LEVEL LAID EACH NIGHT. ${tech.mines.damage} DAMAGE IN ${tech.mines.blastRadius} PX.` });
  blocks.push({ kind: 'item', name: tech.drone.name, text: `${money(tech.drone.baseCost)}, +${money(tech.drone.costGrowth)} PER LEVEL (MAX ${tech.drone.maxLevel}). PATCHES ${plain(tech.drone.repairPerSecond)} WALL HEALTH A SECOND PER LEVEL. WILL NOT REBUILD A FALLEN WALL.` });

  return { title: 'ABILITIES AND TRAPS', nameColumn: 18, blocks };
}

// -----------------------------------------------------------------------------
// 7. PERKS (auto-listed from perk-data.js)
// -----------------------------------------------------------------------------

export function perksSection() {
  const perkConfig = featureConfig('perks');
  const totalWeight = Object.values(RARITIES).reduce((sum, rarity) => sum + rarity.weight, 0);
  const odds = Object.values(RARITIES)
    .map((rarity) => `${rarity.label} ${Math.round((rarity.weight / totalWeight) * 100)}%`)
    .join(', ');

  const blocks = [
    { kind: 'text', text: `AFTER EVERY SURVIVED NIGHT YOU SEE ${perkConfig.choices} RANDOM PERKS AND KEEP ONE FOR THE REST OF THE RUN. ODDS: ${odds}. PERKS THAT COMPLETE A PAIR WITH ONE YOU OWN SHOW UP MORE OFTEN. X2 OR X3 MEANS YOU CAN TAKE IT THAT MANY TIMES.` },
  ];

  const colorFor = { common: 'body', uncommon: 'good', rare: 'rare', legendary: 'gold' };
  for (const [rarityId, rarity] of Object.entries(RARITIES)) {
    blocks.push({ kind: 'gap' });
    blocks.push({ kind: 'head', text: rarity.label, color: colorFor[rarityId] || 'head' });
    for (const perk of PERKS.filter((entry) => entry.rarity === rarityId)) {
      const copies = (perk.stacks || 1) > 1 ? ` X${perk.stacks}` : '';
      blocks.push({ kind: 'item', name: perk.name + copies, text: perk.desc.join(' '), nameColor: colorFor[rarityId] });
    }
  }

  blocks.push({ kind: 'gap' });
  blocks.push({ kind: 'head', text: 'PERK PAIRS (OWN BOTH FOR A BONUS)', color: 'gold' });
  for (const synergy of SYNERGIES) {
    const needs = synergy.needs.map((id) => (PERK_BY_ID[id] ? PERK_BY_ID[id].name : id)).join(' + ');
    blocks.push({ kind: 'item', name: synergy.name, column: 14, text: `${needs}: ${synergy.text}`, nameColor: 'gold' });
  }
  return { title: 'PERKS', nameColumn: 18, blocks };
}
