// =============================================================================
// loot-config.js — every tunable number for loot drops and the combo meter.
// Lives at CONFIG.features.loot at runtime. Edit freely: this is the design
// dashboard for "how generous is the store at 3am".
// =============================================================================

export const LOOT_CONFIG = {
  enabled: true,

  // ---- Drops ----------------------------------------------------------------
  // Chance that a dead scalper drops something, by type. bulkbuyer is a big
  // slow target, so it is always worth walking over to.
  dropChance: { shopper: 0.3, bulkbuyer: 1, default: 0.35 },
  // Guaranteed extra items for tough scalper types.
  extraDrops: { bulkbuyer: 1 },
  // Each combo tier adds this much to the drop chance: streaks feel generous.
  dropChancePerComboTier: 0.03,
  // Relative odds of each kind of item once a drop happens.
  kindWeights: { cash: 40, card: 28, ammo: 14, repair: 8, powerup: 10 },
  // Don't offer a repair kit when the wall is healthier than this (0..1).
  repairOnlyBelowHealth: 0.85,

  // ---- Pickups on the floor ---------------------------------------------------
  pickupLifeSeconds: 7,       // they vanish after this long...
  pickupBlinkSeconds: 2,      // ...and blink for the last part, as a warning
  pickupRadius: 13,           // how close the guard must be to grab one
  magnetRadius: 30,           // inside this, pickups slide toward the guard
  magnetSpeed: 110,
  maxPickupsOnFloor: 24,
  // Loot is flung over the wall into the guard's reach (he can't cross it).
  flightSeconds: 0.6,
  flightArcHeight: 38,
  landingSpreadX: 60,   // how far behind the wall loot can land

  // ---- Cash -------------------------------------------------------------------
  cashValues: [2, 3, 4, 6],            // one is picked at random
  // Combo tier multiplies cash pickups (index = tier). Tier 0 = no combo.
  cashMultiplierByTier: [1, 1.2, 1.4, 1.7, 2, 2.4],

  // ---- Ammo and repair --------------------------------------------------------
  ammoMagazinesGranted: 1.5,            // in magazines of the current weapon
  repairFractionOfWall: 0.25,

  // ---- Temporary power-ups ----------------------------------------------------
  powerups: {
    rapid:  { seconds: 8, fireRateMultiplier: 2.2, label: 'RAPID FIRE', color: '#ffd94a' },
    shield: { seconds: 6, label: 'WALL SHIELD', color: '#58d0ff' },
    slowmo: { seconds: 6, enemySpeedScale: 0.4, label: 'SLOW-MO', color: '#b27cff' },
  },
  powerupWeights: { rapid: 40, shield: 30, slowmo: 30 },

  // ---- Combo ------------------------------------------------------------------
  // A kill within this many seconds of the last one keeps the streak alive.
  comboWindowSeconds: 3.2,
  // Kills needed to reach each tier. Tier 1 = first entry, and so on.
  comboTiers: [
    { kills: 3,  name: 'NICE!',        color: '#9be564', tierUpCash: 3 },
    { kills: 6,  name: 'HOT STREAK!',  color: '#ffd94a', tierUpCash: 6 },
    { kills: 10, name: 'BLAZING!',     color: '#ff9a3c', tierUpCash: 10, grantsPowerup: true },
    { kills: 15, name: 'UNSTOPPABLE!', color: '#ff5a5a', tierUpCash: 18, grantsPowerup: true },
    { kills: 25, name: 'LEGENDARY!',   color: '#ff6ad0', tierUpCash: 30, grantsPowerup: true },
  ],
  // When a streak of 3+ ends it pays this much per kill, per tier reached.
  comboBreakCashPerKillPerTier: 0.25,
  comboPayoutKillCap: 40,   // kills beyond this don't add to the payout

  // ---- Trading cards ------------------------------------------------------------
  // Paid out at sunrise as CARD BINDER, plus a bonus per complete set
  // (one common + one rare + one holo).
  cardRarityWeights: { common: 70, rare: 25, holo: 5 },
  cardValues: { common: 1, rare: 5, holo: 20 },
  completeSetBonus: 12,

  // ---- Boss ---------------------------------------------------------------------
  bossLootItems: 9,

  // ---- Floating text --------------------------------------------------------------
  popupSeconds: 1.1,
};
