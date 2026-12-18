// =============================================================================
// guide-content-a.js — guide pages 1-4: the goal and controls, weapons,
// scalpers, and the boss.
//
// Every number comes from CONFIG (or the feature data) at the moment the guide
// opens, so retuning the game retunes the guide. Only the explanations are
// hand-written, and each was checked against the code that enforces it.
// =============================================================================

import { CONFIG } from '../config.js';
import { getKeys, getPrimaryKey, keyLabel } from '../keybindings.js';
import { percent, money, plain } from './guide-text.js';
import { featureConfig } from './registry.js';
import { MODIFIERS, BOSS_NIGHT_MODIFIERS } from './events-data.js';

// -----------------------------------------------------------------------------
// 1. THE GOAL AND CONTROLS
// -----------------------------------------------------------------------------

function moveKeysText() {
  const actions = ['moveUp', 'moveLeft', 'moveDown', 'moveRight'];
  const main = actions.map((action) => keyLabel(getPrimaryKey(action))).join(' ');
  // Slot 1 is the permanent backup (arrow keys) that can never be remapped away.
  const backups = actions.every((action) => getKeys(action).length > 1) ? ' OR THE ARROW KEYS' : '';
  return main + backups;
}

export function goalSection() {
  const weaponsOnClick = CONFIG.weapons.filter((weapon) => !weapon.autoFire).map((weapon) => weapon.name);

  return {
    title: 'THE GOAL AND CONTROLS',
    nameColumn: 8,
    blocks: [
      { kind: 'head', text: 'THE JOB' },
      { kind: 'text', text: `YOU ARE NIGHT SECURITY. CARD SCALPERS POUR IN FROM THE RIGHT TO BUY OUT THE VENDING MACHINE. HOLD THEM OFF FOR ${CONFIG.night.durationSeconds} SECONDS UNTIL SUNRISE.` },
      { kind: 'gap' },
      { kind: 'head', text: 'HOW YOU LOSE', color: 'bad' },
      { kind: 'text', text: `THE MACHINE HOLDS ${CONFIG.machine.packCount} PACKS. EVERY SCALPER STANDING IN FRONT OF IT BUYS ONE PACK EVERY ${CONFIG.machine.packPurchaseSeconds} SECONDS. ZERO PACKS LEFT AND THE SHIFT IS OVER. THE PACKS ARE YOUR REAL HEALTH BAR.` },
      { kind: 'gap' },
      { kind: 'head', text: 'THE BARRICADE' },
      { kind: 'text', text: `THE WALL (${CONFIG.barricade.maxHealth} HEALTH TO START) STOPS THEM. EACH SCALPER AT IT CHEWS ${CONFIG.scalper.attackDamagePerSecond} DAMAGE A SECOND. IF IT BREAKS THEY WALK STRAIGHT TO THE MACHINE. YOU CAN NEVER WALK PAST IT. DAMAGE CARRIES OVER TO TOMORROW UNTIL YOU PAY FOR REPAIRS.` },
      { kind: 'gap' },
      { kind: 'head', text: 'CONTROLS' },
      { kind: 'item', name: 'MOVE', text: moveKeysText() },
      { kind: 'item', name: 'AIM', text: 'MOUSE' },
      { kind: 'item', name: 'FIRE', text: `HOLD LEFT CLICK. ${weaponsOnClick.join(', ')} FIRE ONCE PER CLICK.` },
      { kind: 'item', name: 'RELOAD', text: keyLabel(getPrimaryKey('reload')) },
      { kind: 'item', name: 'GUNS', text: 'NUMBER KEYS PICK A GUN YOU OWN, IN SHOP ORDER.' },
      { kind: 'item', name: 'Q E F', text: 'ABILITIES. SEE THE ABILITIES PAGE.' },
      { kind: 'item', name: 'ESC', text: 'PAUSE. THE GUIDE IS ON THE PAUSE MENU TOO.' },
      { kind: 'item', name: 'PAD', text: 'A CONTROLLER WORKS TOO.' },
      { kind: 'item', name: 'REMAP', text: 'OPTIONS, THEN CONTROLS. MOVE KEYS AND RELOAD CAN BE CHANGED.' },
    ],
  };
}

// -----------------------------------------------------------------------------
// 2. WEAPONS
// -----------------------------------------------------------------------------

function weaponLine(weapon) {
  const cost = weapon.cost === 0 ? 'FREE' : money(weapon.cost);
  const pellets = weapon.pelletsPerShot > 1 ? ` X${weapon.pelletsPerShot} PELLETS` : '';
  const spare = weapon.reserveAmmo === Infinity ? 'NEVER RUNS DRY' : `${weapon.reserveAmmo} SPARE ROUNDS A NIGHT`;
  const fire = weapon.autoFire ? 'HOLD TO FIRE' : 'ONE SHOT PER CLICK';
  let extra = '';
  if (weapon.kind === 'grenade') extra = ` BLAST ${weapon.blastRadius} PX AFTER ${weapon.fuseSeconds}S.`;
  if (weapon.pierceCount) extra = ` PIERCES ${weapon.pierceCount} BODIES.`;
  return [
    `${cost}. ${weapon.magazineSize} PER MAG, ${weapon.damage} DAMAGE${pellets}, RELOAD ${plain(weapon.reloadSeconds)}S. ${fire}. ${spare}.${extra}`,
    { text: weapon.blurb, color: 'dim' },
  ];
}

export function weaponsSection() {
  const belt = CONFIG.economy.items.find((item) => item.id === 'ammobelt');
  const blocks = [];

  for (const weapon of CONFIG.weapons) {
    blocks.push({ kind: 'item', name: weapon.name, text: weaponLine(weapon) });
  }

  blocks.push({ kind: 'gap' });
  blocks.push({ kind: 'head', text: 'AMMO AND AIM' });
  blocks.push({ kind: 'text', text: `SPARE ROUNDS REFILL EVERY NIGHT.${belt ? ` THE AMMO BELT UPGRADE ADDS ${percent(belt.effectPerLevel)} PER LEVEL.` : ''} UPGRADES AND PERKS CHANGE THESE NUMBERS.` });
  blocks.push({ kind: 'text', text: `HEADSHOTS DO ${percent(CONFIG.headshotMultiplier - 1)} EXTRA AND IGNORE ARMOR. RIOT PLATES ONLY LET ${percent(CONFIG.armorDamageFactor)} OF A BODY SHOT THROUGH, SO AIM HIGH.` });
  blocks.push({ kind: 'text', text: 'YOU CANNOT FIRE WHILE RELOADING. A PARTLY EMPTY MAG CAN BE TOPPED UP EARLY.' });
  return { title: 'WEAPONS', nameColumn: 10, blocks };
}

// -----------------------------------------------------------------------------
// 3. SCALPERS (built from CONFIG.scalperTypes, so new types appear by themselves)
// -----------------------------------------------------------------------------

function speedWord(type) {
  const average = (type.speedMin + type.speedMax) / 2;
  if (average < 26) return 'SLOW';
  if (average > 50) return 'FAST';
  return 'NORMAL';
}

// What each type does. A type with no entry here still shows up, with just
// its numbers, so the guide never hides a new scalper.
function behaviourFor(type) {
  const enemies = featureConfig('enemies') || {};
  const seconds = (value) => `${plain(value)}S`;
  const text = {
    shopper: 'THE BASIC SCALPER. WALKS TO THE WALL AND CHEWS IT.',
    bulkbuyer: 'HUGE, SLOW AND TOUGH. ALWAYS DROPS LOOT, PLUS ONE EXTRA ITEM.',
    runner: 'TINY AND QUICK WITH LITTLE HEALTH. HARD TO HIT.',
    armored: `RIOT PLATES. BODY SHOTS DO ${percent(CONFIG.armorDamageFactor)}. SHOOT THE HEAD.`,
    kid: enemies.kid && `ALWAYS ARRIVES IN A CLUMP OF ${enemies.kid.groupSize}. VERY LITTLE HEALTH EACH.`,
    cutter: enemies.cutter && `BLINKS ${enemies.cutter.blinkDistance} PX FORWARD EVERY ${seconds(enemies.cutter.blinkEverySeconds)} OR SO, SKIPPING THE QUEUE. FLICKERS FIRST.`,
    drone: 'FLIES OVER THE WALL STRAIGHT TO THE MACHINE. NEVER STOPS TO CHEW.',
    thief: 'VAULTS THE WALL, STEALS ONE PACK, RUNS OFF RIGHT. KILL HIM BEFORE HE LEAVES AND THE PACK GOES BACK. NEVER TAKES THE LAST ONE.',
    ram: enemies.ram && `STOPS, RATTLES, THEN CHARGES THE WALL FOR ${enemies.ram.impactDamage} DAMAGE IN ONE HIT.`,
    medic: enemies.medic && `HANGS BACK. REVIVES A DEAD SCALPER AT ${percent(enemies.medic.reviveHealthFraction)} HEALTH AFTER ${seconds(enemies.medic.reviveDelaySeconds)}. SHOOT HIM FIRST TO CANCEL IT. EACH SCALPER REVIVES ONCE.`,
  };
  return text[type.id] || 'A NEW KIND OF SCALPER. NO NOTES YET.';
}

export function scalpersSection() {
  const scalper = CONFIG.scalper;
  const night = CONFIG.night;
  const blocks = [
    { kind: 'text', text: `NIGHT 1 SCALPERS TAKE ${scalper.bulletsToKillOnNightOne} PISTOL SHOTS. EVERY NIGHT ADDS ${scalper.extraBulletsPerNight} SHOT, AND ${percent(night.speedGrowthPerNight)} MORE SPEED. NIGHT 1 BRINGS ${night.assaultSizeOnNightOne}, THEN ${night.assaultGrowthPerNight} MORE EACH NIGHT, ARRIVING FASTER AS DAWN NEARS.` },
    { kind: 'gap' },
  ];

  for (const type of CONFIG.scalperTypes) {
    const stats = `NIGHT ${type.firstNight}+, ${speedWord(type)}, HEALTH X${plain(type.healthScale)}.`;
    blocks.push({
      kind: 'item',
      name: type.name,
      text: [behaviourFor(type), { text: stats, color: 'dim' }],
    });
  }
  return { title: 'THE SCALPERS', nameColumn: 13, blocks };
}

// -----------------------------------------------------------------------------
// 4. THE BOSS
// -----------------------------------------------------------------------------

export function bossSection() {
  const boss = CONFIG.boss;
  const arrives = Math.round(boss.arrivesAtProgress * CONFIG.night.durationSeconds);
  const enragedPercent = percent(boss.enragedAtHealthFraction);
  const bossNightModifiers = BOSS_NIGHT_MODIFIERS.map((id) => MODIFIERS[id].title).join(' OR ');

  return {
    title: boss.name,
    nameColumn: 9,
    blocks: [
      { kind: 'text', text: `EVERY ${boss.everyNights} NIGHTS (${[1, 2, 3].map((n) => n * boss.everyNights).join(', ')}...) HE WALKS IN FROM THE RIGHT ABOUT ${arrives} SECONDS IN. HE HAS ${boss.healthPerNight} HEALTH TIMES THE NIGHT NUMBER.` },
      { kind: 'gap' },
      { kind: 'head', text: 'THE RHYTHM', color: 'good' },
      { kind: 'text', text: `NORMAL SHOTS BOUNCE OFF HIS PLATING FOR ${percent(boss.armorDamageFactor)} DAMAGE. DO NOT CHIP AWAY. WAIT.` },
      { kind: 'item', name: 'WIND-UP', text: `EVERY ${plain(boss.windupEverySeconds)}S HE REARS BACK AND A WEAK POINT OPENS ON HIS CHEST FOR ${plain(boss.windupSeconds)}S.` },
      { kind: 'item', name: 'HIT IT', text: `CHEST HITS COUNT X${boss.weakPointMultiplier}. LAND ${boss.interruptDamage} DAMAGE IN ONE WINDOW AND HIS CHARGE IS BROKEN.` },
      { kind: 'item', name: 'STAGGER', text: `HE FALLS FACE DOWN FOR ${plain(boss.staggerSeconds)}S AND EVERY SHOT DOES FULL DAMAGE. UNLOAD.` },
      { kind: 'item', name: 'MISS', text: `HE CHARGES AND SLAMS THE WALL FOR ${boss.slamDamage} DAMAGE. THEN HE CHEWS IT AT ${boss.attackDamagePerSecond} A SECOND.`, nameColor: 'bad' },
      { kind: 'gap' },
      { kind: 'head', text: 'HIS TRICKS', color: 'bad' },
      { kind: 'item', name: 'FRIENDS', text: `CALLS ${boss.summonCount} SCALPERS EVERY ${plain(boss.summonEverySeconds)}S.` },
      { kind: 'item', name: 'ENRAGED', text: `BELOW ${enragedPercent} HEALTH: ${plain(boss.windupSecondsEnraged)}S WINDOWS, ONE EXTRA FRIEND, AND FRIENDS COME SOONER.` },
      { kind: 'gap' },
      { kind: 'head', text: 'THE REWARD' },
      { kind: 'text', text: `${money(boss.bounty)} BOUNTY AT SUNRISE, PLUS A SHOWER OF LOOT WITH TWO HOLO CARDS. BOSS NIGHTS CAN ONLY ROLL ${bossNightModifiers}.` },
    ],
  };
}
