// skills.mjs — what separates a noob from a pro, as plain numbers.
// Tweak a number here and every bot of that level changes. No logic in here.

export const SKILLS = {
  noob: {
    // How often the bot makes a fresh decision, in seconds (human reaction).
    thinkSeconds: 0.45,
    // How fast the crosshair can swing, pixels per second.
    aimSpeed: 150,
    // Random aim error in pixels (standard-ish deviation), re-rolled each decision.
    aimErrorPixels: 16,
    // Leads moving targets? 0 = aims where they ARE, 1 = perfect intercept.
    leadFactor: 0,
    // Only fires once the crosshair is within this many px of the aim point.
    // Infinity = trigger-happy, fires while still swinging.
    fireTolerancePixels: Infinity,
    // Presses R on purpose when calm and the magazine is below this fraction.
    // 0 = never (lets the empty-gun auto reload do it, mid-fight).
    reloadWhenCalmBelow: 0,
    // Swaps weapons deliberately? false = stays on the pistol, rarely fiddles.
    swapsWeapons: false,
    smartWeaponChoice: false,
    // Aims at the boss weak point while it is open?
    usesBossWeakPoint: 0.1,
    // Targeting: 'nearest-to-guard' | 'nearest-to-wall' | 'threat'
    targeting: 'nearest-to-guard',
    // Shopping: 'random' | 'sensible' | 'optimal'
    shopping: 'random',
    // Chance per shop visit that it forgets to repair the wall.
    skipsRepairChance: 0.5,
  },
  average: {
    thinkSeconds: 0.22,
    aimSpeed: 420,
    aimErrorPixels: 5,
    leadFactor: 0.5,
    fireTolerancePixels: 14,
    reloadWhenCalmBelow: 0.3,
    swapsWeapons: true,
    smartWeaponChoice: false,
    usesBossWeakPoint: 0.6,
    targeting: 'nearest-to-wall',
    shopping: 'sensible',
    skipsRepairChance: 0.1,
  },
  pro: {
    thinkSeconds: 0.08,
    aimSpeed: 1400,
    aimErrorPixels: 1.2,
    leadFactor: 1,
    fireTolerancePixels: 6,
    reloadWhenCalmBelow: 0.7,
    swapsWeapons: true,
    smartWeaponChoice: true,
    usesBossWeakPoint: 1,
    targeting: 'threat',
    shopping: 'optimal',
    skipsRepairChance: 0,
  },

  // ---- HUMAN-LIKE TIER -------------------------------------------------------
  // These two do what real players do and the crude bots never did: walk the
  // guard to loot, aim at heads, use Q/E/F, buy traps, draft perks by merit.
  human: {
    thinkSeconds: 0.16,
    aimSpeed: 800,
    aimErrorPixels: 2.5,
    leadFactor: 0.85,
    fireTolerancePixels: 6,
    reloadWhenCalmBelow: 0.6,
    swapsWeapons: true,
    smartWeaponChoice: true,
    usesBossWeakPoint: 0.85,
    targeting: 'threat',
    shopping: 'human',
    skipsRepairChance: 0.05,
    // --- new human behaviours ---
    humanLike: true,
    headAim: 'armored',        // 'never' | 'armored' | 'always'
    lootReach: 95,             // only notices loot this close (px); undefined = whole strip
    lootMinScore: 1.2,         // ignores crumbs not worth the walk
    perkPolicy: 'human',       // noisy scoring; 'expert' = clean scoring
    abilities: { repairBelow: 0.4, alarmBelow: 0.3, alarmCrowd: 7, saleClump: 5 },
  },
  expert: {
    thinkSeconds: 0.08,
    aimSpeed: 1400,
    aimErrorPixels: 1.2,
    leadFactor: 1,
    fireTolerancePixels: 4,
    reloadWhenCalmBelow: 0.7,
    swapsWeapons: true,
    smartWeaponChoice: true,
    usesBossWeakPoint: 1,
    targeting: 'threat',
    shopping: 'expert',
    skipsRepairChance: 0,
    humanLike: true,
    headAim: 'always',
    lootReach: undefined,
    lootMinScore: 0.8,
    perkPolicy: 'expert',
    abilities: { repairBelow: 0.55, alarmBelow: 0.4, alarmCrowd: 5, saleClump: 4 },
  },
};

export const SKILL_ORDER = ['noob', 'average', 'pro', 'human', 'expert'];
