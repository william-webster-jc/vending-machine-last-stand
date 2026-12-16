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
};

export const SKILL_ORDER = ['noob', 'average', 'pro'];
