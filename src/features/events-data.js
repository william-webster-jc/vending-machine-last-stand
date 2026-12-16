// =============================================================================
// events-data.js — the words and the descriptions for night events.
//
// Kept apart from the logic so Jace can rewrite a joke, rename a night, or
// change what the briefing says without touching anything that runs.
// The NUMBERS (how many extra scalpers, how dark) live in the feature config
// in events.js, which ends up in CONFIG.features.events.
// =============================================================================

// Each modifier is a rule that changes the whole night.
//   pros / cons   lines shown on the briefing screen ('+' good, '-' bad)
export const MODIFIERS = {
  blackFriday: {
    title: 'BLACK FRIDAY',
    color: '#ff5a3c',
    tagline: 'DOORS OPENED AT MIDNIGHT. GOOD LUCK.',
    cons: ['MORE SCALPERS THAN USUAL', 'THEY MOVE FASTER'],
    pros: ['+$1 BONUS FOR EVERY SCALPER STOPPED'],
    tip: 'HOLD THE WALL. DO NOT TRUST THE CROWD.',
  },
  blackout: {
    title: 'BLACKOUT',
    color: '#8fb4ff',
    tagline: 'THE POWER IS OUT. THE MACHINE STILL GLOWS.',
    cons: ['YOU CAN ONLY SEE NEAR YOUR CROSSHAIR', 'SCALPERS ARE JUST RED EYES'],
    pros: ['SCALPERS STUMBLE ABOUT IN THE DARK (SLOWER)'],
    tip: 'SWEEP YOUR FLASHLIGHT ACROSS THE WALL.',
  },
  restock: {
    title: 'RESTOCK RUMOR',
    color: '#ffd23c',
    tagline: 'WORD IS OUT: A FRESH SHIPMENT TONIGHT.',
    cons: ['A BIGGER CROWD HEARD THE RUMOR'],
    pros: ['PAYOUT DOUBLED AT SUNRISE'],
    tip: 'GREED CUTS BOTH WAYS.',
  },
  bargainBin: {
    title: 'BARGAIN BIN',
    color: '#5cff9a',
    tagline: 'EVERYTHING MUST GO. THEY KNOW.',
    cons: ['A STAMPEDE OF FAST RUNNERS', 'MORE SCALPERS OVERALL'],
    pros: ['RUNNERS ARE EXTRA FRAGILE TONIGHT'],
    tip: 'A SHOTGUN LOVES A STAMPEDE.',
  },
  fog: {
    title: 'FOG MACHINE',
    color: '#b8c4d4',
    tagline: 'SOMEONE LEFT THE DISPLAY FOG MACHINE ON.',
    cons: ['SCALPERS HIDE IN THE HAZE', 'THE CLOSE AISLE IS ALL YOU CAN SEE'],
    pros: ['THEY WANDER SLOWLY THROUGH IT'],
    tip: 'LISTEN FOR THE WALL. SHOOT WHAT YOU CAN SEE.',
  },
};

// Which modifiers may roll on a boss night (kept gentle: the boss is enough).
export const BOSS_NIGHT_MODIFIERS = ['restock', 'fog'];

// Mid-night events: id -> what the radio says when it starts.
export const EVENT_ANNOUNCEMENTS = {
  manager: 'THE MANAGER IS DOING A WALKTHROUGH. LOOK BUSY.',
  flicker: 'THE LIGHTS ARE FLICKERING. THAT IS FINE. PROBABLY.',
  rush: 'SCALPERS FLANKING FROM BOTH SIDES. ALL OF THEM.',
  ammo: 'AMMO DELIVERY. IT IS ON THE FLOOR. GO GET IT.',
  wetFloor: 'SPILL IN AISLE 9. SCALPERS ARE SLIPPING. HA.',
};

export const EVENT_FOLLOWUPS = {
  managerPays: 'MANAGER: NICE WORK. HE LEFT YOU A BONUS.',
  managerLeaves: 'MANAGER HAS LEFT THE BUILDING. BREATHE OUT.',
  ammoTaken: 'RELOADED. THE DELIVERY GUY NEVER EVEN SAID HI.',
  ammoMissed: 'THE AMMO CRATE WAS STOLEN. BY A SCALPER. OF COURSE.',
  flickerOver: 'POWER IS BACK. THE LIGHTS ARE FINE. REALLY.',
  wetFloorOver: 'FLOOR IS DRY AGAIN. SCALPERS ARE ANGRY.',
};

// Idle chatter. Short on purpose: the ticker types them out, and each one
// has to fit on one line of the screen.
export const RADIO_CHATTER = [
  'DISPATCH: SOMEONE ASKS WHERE THE BATHROOM IS. AGAIN.',
  'DISPATCH: A SCALPER JUST CALLED ME BRO. STILL MAD.',
  'GUARD 2: I FOUND A SHOPPING CART IN THE CEILING.',
  'DISPATCH: PLEASE STOP THROWING PACKS AT THE CROWD.',
  'MANAGER: WHO ORDERED 400 BOXES OF GLITTER GLUE?',
  'GUARD 2: SMELLS LIKE HOT DOGS. SOMEBODY IS COOKING.',
  'DISPATCH: STORE POLICY IS NO FIGHTING IN THE AISLES.',
  'DISPATCH: BIG SALE ON TOWELS. WHY IS EVERYONE HERE?',
  'GUARD 3: ONE OF THEM IS WEARING A BOOSTER PACK HAT.',
  'DISPATCH: WE HAVE A CODE 7. WHAT IS A CODE 7?',
  'GUARD 2: I AM NOT PAID ENOUGH FOR THIS. ARE YOU?',
  'MANAGER: SMILE. THE CAMERAS ARE WATCHING. (OFF.)',
  'DISPATCH: LOST CHILD AT REGISTER 4. IT IS A SCALPER.',
  'DISPATCH: REMINDER, THE RECEIPT IS NOT A WEAPON.',
  'GUARD 3: THAT VENDING MACHINE IS LOOKING AT ME.',
  'DISPATCH: SOMEONE SAID THEY KNOW THE OWNER. THEY LIE.',
  'DISPATCH: PLEASE HOLD. YOUR NIGHT IS IMPORTANT TO US.',
  'GUARD 2: COFFEE MACHINE IS DOWN. REAL EMERGENCY.',
  'MANAGER: THE NIGHT SHIFT IS A FAMILY. A LOUD FAMILY.',
  'DISPATCH: SCALPER DEMANDS A RAIN CHECK. DENIED.',
];

// A different radio voice for each modifier, played when the shift begins.
export const MODIFIER_OPENERS = {
  blackFriday: 'DISPATCH: THE DOORS ARE OPEN. WE SAW IT ON THE NEWS.',
  blackout: 'DISPATCH: BREAKER IS TRIPPED. ONE FLASHLIGHT. YOURS.',
  restock: 'DISPATCH: SOMEONE POSTED A RUMOR ONLINE. IT WAS ME.',
  bargainBin: 'DISPATCH: CLEARANCE SIGN FELL. THEY CHEERED.',
  fog: 'DISPATCH: WHO OWNS A FOG MACHINE? WHY IS IT ON?',
};
