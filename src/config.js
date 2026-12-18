// =============================================================================
// config.js — EVERY tunable number in the game lives in this one file.
//
// This is your design dashboard. Change a number here, refresh the browser,
// and the game looks or feels different. You never have to open a logic file
// to re-balance or re-colour anything.
//
// Nothing in here "does" anything. It's just a list of settings that the rest
// of the game reads from.
// =============================================================================

export const CONFIG = {

  // Per-feature settings. Each feature in src/features/ ships its own defaults
  // and they are merged in here at startup (see features/registry.js).
  features: {},

  // ---------------------------------------------------------------------------
  // SCREEN
  // The game is drawn at this deliberately tiny size, then scaled up by a whole
  // number (2x, 3x, 4x...) to fill your window. Scaling by whole numbers is what
  // keeps the pixels sharp and square instead of smeared. That's the 8-bit look.
  // ---------------------------------------------------------------------------
  screen: {
    width: 384,
    height: 216,
  },

  // ---------------------------------------------------------------------------
  // THE MALL
  // horizonY is where the back wall meets the floor.
  // walkTopY / walkBottomY are how far "back" and "forward" the guard's feet can
  // go. That gap is your roomy patrol band — the space you back up and strafe
  // inside while shooting. Widen it to give yourself more room to maneuver.
  // ---------------------------------------------------------------------------
  world: {
    horizonY: 118,
    walkTopY: 142,
    walkBottomY: 206,
    tileSize: 16,
  },

  // ---------------------------------------------------------------------------
  // THE VENDING MACHINE — the thing you're protecting. Sits on the far left.
  // footY is where its base rests on the floor.
  // ---------------------------------------------------------------------------
  machine: {
    x: 16,
    width: 64,
    height: 88,
    footY: 148,

    // How many packs are inside. This is your SECOND health bar: scalpers who
    // reach the machine buy them one at a time, and when the last one goes,
    // the night is lost. It's also how many packs are drawn behind the glass,
    // so the stock you see is the stock you have.
    packCount: 12,

    // How long ONE scalper takes to buy ONE pack. Two scalpers empty it twice
    // as fast, ten of them ten times as fast — so thinning the crowd genuinely
    // buys you time, which is what makes a comeback possible.
    // Drop this to 0.2 and reaching the machine is close to instant death.
    packPurchaseSeconds: 2.2,

    stockBarWidth: 52,
    stockBarHeight: 4,
    stockBarOffsetY: 10,
  },

  // ---------------------------------------------------------------------------
  // THE BARRICADE — your health bar, in wall form. Scalpers stop here and chew
  // through it. You can never walk past it.
  // ---------------------------------------------------------------------------
  barricade: {
    // Lined up with the gap between the 3rd and 4th windows.
    x: 149,
    width: 28,
    topY: 92,
    bottomY: 210,
    plankHeight: 9,

    // How much punishment the wall takes before it breaks open. This is
    // effectively your health bar for the whole night.
    maxHealth: 200,

    // Keeps YOU penned in even after the wall is smashed. Scalpers always come
    // through a breach; this is only about whether you can push forward onto
    // their side of it. Set false to let yourself advance into the rubble.
    blocksGuardWhenBroken: true,

    healthBarWidth: 40,
    healthBarHeight: 4,
    healthBarOffsetY: 12,
  },

  // ---------------------------------------------------------------------------
  // SCALPER TYPES
  //
  // Every kind of scalper is an entry in this list. They share all their
  // behaviour — walk in, chew the wall, mob the machine — and differ only in
  // these numbers, so a new type is a new entry rather than new code.
  //
  //   healthScale / sizeScale  relative to the plain scalper
  //   spawnWeight    how often it turns up. Higher = more common.
  //   firstNight     the night it starts appearing at all
  //   armored        body shots barely scratch it; aim for the head
  // ---------------------------------------------------------------------------
  scalperTypes: [
    {
      id: 'shopper',
      name: 'SCALPER',
      healthScale: 1,
      sizeScale: 1,
      speedMin: 20,
      speedMax: 52,
      spawnWeight: 100,
      firstNight: 1,
      armored: false,
    },
    {
      id: 'bulkbuyer',
      name: 'BULK BUYER',
      // Slow, huge, and takes most of a magazine. Ignore one and it will
      // still be there chewing the wall when everything else is dead.
      healthScale: 3.2,
      sizeScale: 1.75,
      speedMin: 11,
      speedMax: 18,
      spawnWeight: 22,
      firstNight: 2,
      armored: false,
    },
    {
      // Tiny, frail, and at the barricade before you've finished reloading.
      // The one you have to deal with first even though it dies easiest.
      id: 'runner',
      name: 'LINE RUNNER',
      healthScale: 0.4,
      sizeScale: 0.68,
      speedMin: 70,
      speedMax: 96,
      spawnWeight: 34,
      firstNight: 2,
      armored: false,
    },
    {
      id: 'armored',
      name: 'RIOT BUYER',
      // Front plate soaks almost everything. The head is the only way in,
      // and you have to take it while it walks at you.
      healthScale: 1.5,
      sizeScale: 1.2,
      speedMin: 17,
      speedMax: 28,
      spawnWeight: 20,
      firstNight: 3,
      armored: true,
    },
  ],

  // How much of a shot gets through a riot plate. At 0.15 it takes nearly
  // seven body shots to do the damage of one to the head.
  armorDamageFactor: 0.15,

  // A bonus for hitting ANY scalper in the head, armoured or not. Deliberately
  // small: it should reward taking the moment to aim, not punish you for
  // spraying at a crowd that's already through the wall.
  headshotMultiplier: 1.1,

  // ---------------------------------------------------------------------------
  // SCALPERS — they walk in from the right and tear at the barricade.
  // Different scalper types arrive in M14; for now they're all the same.
  // ---------------------------------------------------------------------------
  scalper: {
    width: 18,
    height: 36,

    // How many bullets it takes to drop one, on night one, with the pistol
    // you start with. Their actual health is worked out from this and the
    // base bullet damage, so these numbers mean what they say.
    bulletsToKillOnNightOne: 3,

    // Scalpers get tougher every night: night 2 takes 4 bullets, night 3
    // takes 5, and so on. Buying HEAVIER ROUNDS is what claws that back.
    extraBulletsPerNight: 1.15,

    // Each scalper gets its own walking speed somewhere in this range, in
    // pixels per second. A WIDE range is what makes a crowd read as a crowd:
    // stragglers you can ignore for a moment, and runners you have to deal
    // with right now.
    //
    // The approach runway is about 207px, so a slow one takes ~10 seconds to
    // cross it and a fast one about 4.
    speedMin: 20,
    speedMax: 52,

    // How much barricade health they chew through per second, once they're on
    // it. At 6, a single scalper takes 20 seconds to break a full wall.
    attackDamagePerSecond: 6,

    // Scalpers shove each other apart rather than standing in the same spot.
    // separationY is how close in DEPTH two of them have to be before they
    // count as sharing a spot at all — stand far enough apart front-to-back
    // and you can overlap on screen quite happily.
    separationX: 12,
    separationY: 8,

    // Once the wall is down they mob the FRONT of the machine — that's where
    // the glass and the dispenser are, so it's the only place you can
    // actually buy anything. Each one picks a spot up to this many pixels
    // forward of the machine's base, giving the crowd depth instead of one
    // flat line pressed against the glass.
    crowdSpread: 44,

    // How close they get before they stop and start attacking.
    attackReach: 3,

    // How long a scalper flashes white after being hit. Small, but it's the
    // difference between 'did that connect?' and knowing it did — and it
    // matters most on armoured ones, where the answer isn't obvious.
    hitFlashSeconds: 0.07,

    // How far off the right edge they appear, so they walk into view rather
    // than blinking into existence. How MANY arrive is set by night.js now.
    spawnMargin: 20,
  },

  // ---------------------------------------------------------------------------
  // THE GUARD — you. startX/startY is where you begin the night. y is your FEET,
  // not your head, because feet are what touch the floor.
  // ---------------------------------------------------------------------------
  guard: {
    startX: 110,
    startY: 188,
    width: 18,
    height: 36,

    // How fast you walk, in pixels per second. Higher = faster.
    // The patrol strip is roughly 110 pixels wide, so at 82 it takes you a
    // little over a second to cross it end to end.
    speed: 82,

    // Moving up and down is slower than moving left and right, because in a
    // side-on view "up" means walking deeper into the screen, which covers
    // less ground than walking across it. Set this to 1 for equal speed.
    verticalSpeedFactor: 0.7,

    // How much breathing room to leave between you and the machine or the
    // barricade, so you stop just short instead of clipping into them.
    clearance: 5,

    // How high up the body the shooting arm comes out of, measured up from
    // the feet. Bigger = the gun sits higher on his chest.
    shoulderHeight: 21,

    // How far the arm reaches out from the shoulder, in pixels.
    armLength: 8,

    // How far past the hand the barrel sticks out. Shots are born here, so
    // they appear to leave the gun rather than the guard's chest.
    barrelLength: 7,
  },

  // ---------------------------------------------------------------------------
  // THE WEAPON — the pistol you start the night with. More guns arrive in M15.
  // ---------------------------------------------------------------------------
  // A short delay after swapping weapons, so you can't dodge a reload by
  // flicking between two guns.
  weaponSwapSeconds: 0.22,

  // ---------------------------------------------------------------------------
  // WEAPONS
  //
  // Every gun is an entry in this list. Adding a fifth one is a new entry and
  // nothing else — no new code. The tradeoffs come entirely from these
  // numbers, so this is where you balance the whole arsenal.
  //
  //   magazineSize        rounds before you have to reload
  //   reloadSeconds       how long that takes, stood there defenceless
  //   fireIntervalSeconds delay between shots
  //   damage              PER PELLET, before your damage upgrade
  //   pelletsPerShot      shotguns fire several at once
  //   spreadDegrees       how wide the cone is; accuracy, basically
  // ---------------------------------------------------------------------------
  weapons: [
    {
      id: 'pistol',
      name: 'PISTOL',
      blurb: 'RELIABLE. NEVER LEAVES YOU.',
      magazineSize: 12,
      reloadSeconds: 1.1,
      fireIntervalSeconds: 0.16,
      damage: 10,
      pelletsPerShot: 1,
      spreadDegrees: 2,
      bulletSpeed: 420,
      autoFire: true,
      cost: 0,
      kind: 'gun',

      // The sidearm never runs dry. Everything else is finite, and this is
      // what stops that being a death sentence — you always have SOMETHING.
      reserveAmmo: Infinity,
    },
    {
      id: 'shotgun',
      name: 'SHOTGUN',
      blurb: 'CLEARS THE BARRICADE',
      magazineSize: 6,
      reloadSeconds: 1.9,
      fireIntervalSeconds: 0.62,
      damage: 9,
      pelletsPerShot: 6,
      spreadDegrees: 18,
      bulletSpeed: 370,
      autoFire: false,
      cost: 190,
      kind: 'gun',
      reserveAmmo: 48,
    },
    {
      id: 'uzi',
      name: 'UZI',
      blurb: 'FAST AND SLOPPY',
      magazineSize: 32,
      reloadSeconds: 2.3,
      fireIntervalSeconds: 0.055,
      damage: 5,
      pelletsPerShot: 1,
      spreadDegrees: 11,
      bulletSpeed: 460,
      autoFire: true,
      cost: 220,
      kind: 'gun',
      reserveAmmo: 240,
    },
    {
      id: 'grenades',
      name: 'GRENADES',
      blurb: 'LOBBED. HITS A WHOLE CROWD.',
      magazineSize: 3,
      reloadSeconds: 3.4,
      fireIntervalSeconds: 0.9,
      damage: 30,
      pelletsPerShot: 1,
      spreadDegrees: 0,
      autoFire: false,
      cost: 260,
      kind: 'grenade',
      reserveAmmo: 9,

      // Grenade-only. It's lobbed rather than fired, so it travels at a
      // throwable pace, arcs through the air, and goes off on a fuse.
      throwSpeed: 165,
      fuseSeconds: 0.9,
      blastRadius: 34,
      arcHeight: 22,
      explosionSeconds: 0.28,
    },
    {
      id: 'railgun',
      name: 'RAILGUN',
      blurb: 'PUNCHES THROUGH A WHOLE QUEUE',
      // Slow, precious, and it does not stop at the first thing it hits.
      // Lined up on a queue at the barricade it clears the lot.
      magazineSize: 2,
      reloadSeconds: 2.6,
      fireIntervalSeconds: 1.1,
      damage: 34,
      pelletsPerShot: 1,
      spreadDegrees: 0,
      bulletSpeed: 780,
      autoFire: false,
      cost: 360,
      kind: 'gun',
      reserveAmmo: 16,

      // How many scalpers one shot can pass through before it stops.
      pierceCount: 6,
    },
  ],

  // ---------------------------------------------------------------------------
  // BULLETS
  // ---------------------------------------------------------------------------
  bullet: {
    // Pixels per second. The screen is only 384 wide, so 420 crosses it in
    // under a second — fast, but you can still see it travel.
    speed: 420,

    width: 4,
    height: 2,

    // The REFERENCE damage used to work out how much health a scalper has.
    // It matches the starting pistol, which is what 'three bullets to kill'
    // is measured against. Each weapon carries its own real damage.
    damage: 10,

    // How far off-screen a bullet gets before we throw it away. A little
    // margin stops them visibly blinking out right at the edge.
    despawnMargin: 12,
  },

  // ---------------------------------------------------------------------------
  // PALETTE — bright, saturated, cartoon. Scott Pilgrim / Plants vs Zombies.
  // Swap any of these hex codes to re-skin the whole game instantly.
  // ---------------------------------------------------------------------------
  colors: {
    // Night sky seen through the mall windows
    skyNight: '#1b1b3a',
    star: '#f4f0d8',
    moon: '#f7f3d9',

    // THE STORE, 3am, half the lights dead.
    //
    // This is a dark room with POOLS of light in it, not a lit room. Most of
    // the store sits in shadow; the working fixtures cut bright cones out of
    // it. That contrast is what makes a big-box store at night feel like the
    // inside of a DOOM level rather than a Tuesday afternoon.
    ceiling: '#0e1016',
    ceilingRib: '#171a23',
    fluorescent: '#fff6c8',
    fluorescentGlow: '#6a6446',
    fluorescentDead: '#23262f',

    wallBack: '#333a4a',
    wallLit: '#4a5468',
    wallTrimUpper: '#232936',
    wallBaseboard: '#15181f',
    windowFrame: '#1a1d26',

    // Hanging department signs — still lit, still corporate blue, which is
    // exactly what makes them eerie in a dark store.
    signBlue: '#0d63b0',
    signBlueDark: '#062f58',
    signText: '#cfe2ff',
    signPole: '#2a303c',

    // Shelving. Product keeps its colour but loses most of its brightness,
    // so it reads as stock in shadow rather than as a rainbow.
    shelfFrame: '#3d4454',
    shelfFrameDark: '#232936',
    shelfBack: '#2a303e',
    shelfShadow: '#171b24',
    productColors: [
      '#8c2f2c', '#94541c', '#8f7a22', '#2e6b32',
      '#264d7d', '#573380', '#8a4266', '#276f74',
    ],
    productLitColors: [
      '#d8443c', '#e88a2a', '#e8c53a', '#4aa84a',
      '#3a78c4', '#8a4fc0', '#d86aa0', '#3fb0b8',
    ],

    // Polished floor: dark, with hard specular pools under the live fixtures.
    floorLight: '#2b303c',
    floorDark: '#232833',
    floorGrout: '#1a1e27',
    floorContactShadow: '#101319',
    floorSheen: '#5a6478',
    floorPool: '#454f62',

    // Vending machine
    machineBody: '#d6403f',
    machineDark: '#8d2020',
    machineTrim: '#f4f1e4',
    machineGlass: '#16203a',
    machineGlassShine: '#5f83c0',
    machineSlot: '#0f1220',

    // Booster packs. Each one is a foil wrapper: a hang tab at the top, a
    // bright art panel, a title stripe and a dark foot. Every pack gets a
    // different art colour from this list so a full machine looks stocked
    // rather than tiled.
    packFoil: '#e8ecf5',
    packFoilShine: '#ffffff',
    packEdge: '#2a2f42',
    packStripe: '#1d2440',
    packTab: '#c4cad8',
    packColors: [
      '#e0434f', '#f0913a', '#f5d63f', '#4fbf5a',
      '#3f8fe0', '#9a5fd8', '#e05fa8', '#3fc4c4',
    ],

    // Barricade
    barricadeWood: '#8c5c33',
    barricadeWoodLight: '#ab7342',
    barricadeWoodDark: '#5f3d21',
    barricadeNail: '#43342a',

    // THE GUARD. Mall security kitted out like a marine: olive-green
    // fatigues, a dark plate carrier that gives the silhouette its weight,
    // and a visored helmet. DOOM by way of a staff room.
    guardUniform: '#5f9138',
    guardUniformDark: '#3a5c1f',
    guardVest: '#2b2f36',
    guardVestDark: '#15181d',
    guardVisor: '#5fe0b0',
    guardSkin: '#eab58d',
    guardCap: '#232830',
    guardBoot: '#14161b',
    guardBadge: '#f0cf42',
    gunMetal: '#6a707d',
    gunMetalDark: '#31353d',

    // Juice
    sparkHot: '#fff3c4',
    sparkCool: '#f0a03c',
    smokePuff: '#6b6478',
    casing: '#d8b25a',
    splinter: '#a8703f',

    // The boss
    bossCoat: '#3b2a52',
    bossCoatDark: '#261a38',
    bossSkin: '#d9a070',
    bossShades: '#151020',
    bossPlate: '#7d8499',
    bossPlateDark: '#4c5266',
    bossCase: '#8a5a32',
    weakPointIdle: '#5a3040',
    weakPointOpen: '#ff4d6a',
    weakPointGlow: '#ffd479',
    bossBarFill: '#e0407a',
    bossBarTrack: '#2a1226',
    bossBarEdge: '#12080f',

    // SCALPER TYPES. Each one gets its own palette AND its own prop, because
    // at this size a silhouette reads across the room long before a colour
    // does — which is exactly how Plants vs Zombies tells its zombies apart.
    bruteHoodie: '#8f3f2a',
    bruteHoodieDark: '#5e2718',
    bruteTrim: '#e0a03c',

    runnerHoodie: '#2f9fb8',
    runnerHoodieDark: '#1c6a7c',
    runnerTrim: '#f0e04a',

    armorPlate: '#98a2b8',
    armorPlateDark: '#5a6274',
    armorVisor: '#ff5a4a',

    // Shared scalper bits
    scalperDenim: '#3a4460',
    scalperDenimDark: '#262e44',
    cardboardSign: '#c99a5a',
    cardboardSignDark: '#8f6a38',
    phoneGlow: '#7ce0ff',
    trolleyMetal: '#aab2c0',

    // Scalpers — bright and cartoonish, never menacing
    scalperHoodie: '#8a54e0',
    scalperHoodieDark: '#6234b4',
    scalperSkin: '#d99a6c',
    scalperPants: '#39394d',
    scalperShoe: '#ececf2',
    scalperBackpack: '#e0547a',
    scalperPhone: '#5ad6e8',

    // Health bars
    healthBarOutline: '#1a1522',
    healthBarEmpty: '#453a4d',
    healthBarGood: '#5fd65f',
    healthBarWarning: '#e8c34a',
    healthBarCritical: '#e05454',

    // Title and menus — bright fills over a heavy black keyline, the way a
    // Scott Pilgrim menu is built.
    titleVeil: 'rgba(10, 7, 20, 0.92)',
    inkOutline: '#0d0a14',
    titleMain: '#3fb4f0',
    titleSub: '#ec3b46',
    titleRule: '#2a2340',

    menuItem: '#3fb4f0',
    menuItemSelected: '#ffffff',

    // The selected row sits on a solid bar rather than just changing colour.
    // The bar is the bright one: against a dark screen a black bar vanishes,
    // so the colour has to come from the highlight itself.
    menuHighlightBar: '#f0408a',
    menuHighlightEdge: '#8a1a4c',
    menuHighlightAccent: '#ffe27a',

    // Menu screens get their own patterned backdrop rather than a dimmed
    // view of the mall, so a menu reads as a menu.
    menuBackdrop: '#16224a',
    menuBackdropAlt: '#1b2a58',

    // Shop
    shopVeil: 'rgba(14, 10, 24, 0.94)',
    shopPanel: '#1b2a52',
    shopPanelEdge: '#e8ecf5',
    shopName: '#f4f0e4',
    shopBlurb: '#9a93ad',
    cash: '#7ae06a',
    cashShort: '#e06a6a',
    shopMaxed: '#6ad0e0',

    // Night survived screen
    sunriseTitle: '#ffd479',
    sunriseVeil: 'rgba(24, 14, 30, 0.74)',

    // Sun and wave banner
    sun: '#ffe9a8',
    sunGlow: '#ffb45e',
    waveBanner: '#ffe27a',
    waveBannerShadow: '#301a2a',

    // Game over screen
    gameOverVeil: 'rgba(12, 8, 20, 0.78)',
    // Pause text sits over a busy scene, so it gets a heavier dim than game over.
    pauseVeil: 'rgba(12, 8, 20, 0.92)',
    gameOverTitle: '#ff5d5d',
    gameOverText: '#f4f0e4',
    gameOverDim: '#9a93ad',
    gameOverHint: '#7ae0b0',

    // Hired crew wear the same kit in a colder colour, so they read as
    // colleagues rather than as a different species.
    hireUniform: '#3f7fa8',
    hireUniformDark: '#265470',
    hireCap: '#1b2730',

    // Barricade tech
    turretBody: '#4a5262',
    turretBodyDark: '#2a303c',
    turretBarrel: '#7d8699',
    mineBody: '#7a3030',
    mineLight: '#ff5a4a',
    mineLightDim: '#4a1e1e',
    droneBody: '#3f7fa8',
    droneBodyDark: '#255170',
    droneRotor: '#9ec8e0',
    droneBeam: '#5fe0b0',

    // HUD
    hudPanel: 'rgba(8, 10, 16, 0.72)',
    hudEdge: '#39405266',
    hudLabel: '#7d879e',
    hudValue: '#e8ecf5',
    hudNightBarTrack: '#1b2130',
    hudNightBarFill: '#3fb4f0',
    hudNightBarDawn: '#ffb45e',
    hudWallGood: '#5fd65f',
    hudWallWarn: '#e8c34a',
    hudWallCritical: '#e05454',

    // Weapon slot bar
    slotEmpty: '#14182c',
    slotFilled: '#232a4a',
    slotEdge: '#3a4470',
    slotEdgeActive: '#ffe27a',
    slotNumber: '#6d779e',
    slotNumberActive: '#ffe27a',
    iconMetal: '#8a93ad',
    iconMetalLight: '#ccd3e5',
    iconMetalDark: '#525a78',
    iconGrip: '#8a5a32',
    iconBrass: '#e0b040',

    // Reserve ammo readout
    reserveAmmo: '#9aa4bd',
    reserveAmmoLow: '#f0a03c',
    reserveAmmoOut: '#e05454',

    // Ammo readout and grenades
    ammoFull: '#e8ecf5',
    ammoLow: '#f0a03c',
    ammoEmpty: '#e05454',
    reloadBar: '#3fb4f0',
    reloadBarTrack: '#1b2a52',
    grenadeBody: '#4a7a3a',
    grenadeTop: '#2e4d28',
    blastInner: '#fff3c4',
    blastOuter: '#f08a3c',

    // Bullets and crosshair
    bulletCore: '#fff3a8',
    bulletEdge: '#f2913c',
    crosshair: '#f4f0d8',

    // Debug readout
    debugText: '#9dff7a',
    debugLabel: '#7a7a96',
  },

  // ---------------------------------------------------------------------------
  // THE NIGHT
  //
  // A shift runs for a fixed length of time and ends at sunrise. Waves are
  // scheduled inside that window rather than waiting for you to clear them,
  // which is what lets the sky double as the clock.
  // ---------------------------------------------------------------------------
  night: {
    // How long one night lasts, in seconds. This is the single biggest dial
    // on the whole game — it sets how long a run takes and how much
    // punishment a night adds up to.
    durationSeconds: 75,

    // How many scalpers turn up over the whole of night one.
    //
    // They arrive as ONE CONTINUOUS ASSAULT, not as separate waves with rests
    // in between. A night is a wave. Night one is wave one.
    assaultSizeOnNightOne: 65,

    // Added to the assault for every night you survive. Tuned down after the
    // bot playtests found night two was a cliff (everyone died there).
    assaultGrowthPerNight: 12,

    // How much denser the end of the night is than the start. At 3, the last
    // scalpers pour in three times as fast as the first ones trickled.
    //
    // This is the shape of the pressure: a manageable opening that builds
    // into something you're barely holding as the sun comes up.
    pressureBuildUp: 2.2,

    // Scalpers get faster every night. (0.05 -> 0.095 in the human-bot pass:
    // players who loot and use abilities were never running out of road.)
    speedGrowthPerNight: 0.095,

    // How long the "NIGHT 3" banner stays up when a shift begins.
    nightBannerSeconds: 2.4,
  },

  // ---------------------------------------------------------------------------
  // THE SKY
  //
  // The clock you read by looking up. Each stage is a point in the night, the
  // sky colour there, and how visible the stars are. Everything between two
  // stages is blended, so the change is continuous rather than snapping.
  // ---------------------------------------------------------------------------
  sky: {
    stages: [
      { at: 0.00, color: '#161634', starVisibility: 1.00 },
      { at: 0.50, color: '#1f1f45', starVisibility: 0.95 },
      { at: 0.72, color: '#3b3163', starVisibility: 0.45 },
      { at: 0.86, color: '#7e4f7c', starVisibility: 0.10 },
      { at: 0.94, color: '#c9707a', starVisibility: 0.00 },
      { at: 0.98, color: '#e8a068', starVisibility: 0.00 },
      { at: 1.00, color: '#ffd9a2', starVisibility: 0.00 },
    ],

    // When the moon has fully set and when the sun starts to climb.
    moonSetsAt: 0.70,
    sunRisesAt: 0.80,

    // A warm wash over the whole mall as dawn arrives, so the room lights up
    // with the sky instead of staying pitch dark behind a bright window.
    dawnWashStartsAt: 0.74,
    dawnWashMaxAlpha: 0.30,
    dawnWashColor: '255, 190, 120',
  },

  // ---------------------------------------------------------------------------
  // DIFFICULTY
  //
  // The dials you've been editing by hand, packaged into choices a player can
  // make from the options screen. Each is a multiplier on the real numbers.
  // ---------------------------------------------------------------------------
  difficulty: {
    presets: [
      {
        id: 'quiet',
        name: 'QUIET SHIFT',
        blurb: 'FEWER, SLOWER, STURDIER WALL',
        assaultScale: 0.8,
        speedScale: 0.9,
        wallScale: 1.25,
      },
      {
        id: 'nightshift',
        name: 'NIGHT SHIFT',
        blurb: 'THE JOB AS ADVERTISED',
        assaultScale: 1,
        speedScale: 1,
        wallScale: 1,
      },
      {
        id: 'blackfriday',
        name: 'BLACK FRIDAY',
        blurb: 'MORE, FASTER, WEAKER WALL',
        assaultScale: 1.2,
        speedScale: 1.08,
        wallScale: 0.95,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // PAY AND UPGRADES
  //
  // What you earn for a night's work, and what you can spend it on the next
  // day. Every effect is a number here, so the whole economy is yours to bend.
  // ---------------------------------------------------------------------------
  economy: {
    // Flat pay for turning up and surviving.
    basePayPerNight: 40,

    // Piece rate, so playing well pays better than merely surviving.
    payPerScalperStopped: 3,
    payPerPackSaved: 6,

    // A bonus for never letting the wall fall. This is what makes repairing
    // compete with upgrading — a strong wall keeps paying you back.
    barricadeHeldBonus: 30,

    // What it costs to put one point of health back into the barricade.
    // Damage carries over between nights, so this bill follows you.
    repairCostPerPoint: 0.55,

    // Each upgrade is just an entry in this list. Adding a new one is a new
    // entry plus a line in getStats() — no new systems.
    items: [
      {
        id: 'reinforce',
        name: 'REINFORCE WALL',
        blurb: 'MAX BARRICADE',
        effectPerLevel: 40,
        maxLevel: 5,
        baseCost: 70,
        costGrowth: 45,
      },
      {
        id: 'damage',
        name: 'HEAVIER ROUNDS',
        blurb: 'BULLET DAMAGE',
        // A PERCENTAGE rather than a flat bonus, so it helps every weapon
        // equally. A flat +4 would be a 40% boost to the pistol and an 80%
        // boost to the uzi's weaker rounds.
        effectPerLevel: 0.18,
        maxLevel: 5,
        baseCost: 60,
        costGrowth: 40,
      },
      {
        id: 'firerate',
        name: 'FASTER TRIGGER',
        blurb: 'SHOTS PER SECOND',
        // A multiplier on the delay between shots, so each level shaves 12%
        // off. Multiplying rather than subtracting stops it ever reaching a
        // delay of zero, which would fire infinite bullets in one frame.
        effectPerLevel: 0.88,
        maxLevel: 5,
        baseCost: 65,
        costGrowth: 45,
      },
      {
        id: 'ammobelt',
        name: 'AMMO BELT',
        blurb: 'SPARE ROUNDS',
        // A multiplier on every weapon's reserve except the pistol, which is
        // already infinite. Each level is another 40% of a full load.
        effectPerLevel: 0.4,
        maxLevel: 4,
        baseCost: 75,
        costGrowth: 55,
      },
      {
        id: 'boots',
        name: 'BETTER BOOTS',
        blurb: 'MOVE SPEED',
        effectPerLevel: 12,
        maxLevel: 4,
        baseCost: 50,
        costGrowth: 35,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // THE BOSS
  //
  // THE RESELLER turns up every few nights. He is not a big scalper with more
  // health — he's a rhythm.
  //
  // Ordinary fire barely scratches his plating. The real damage only happens
  // during the moment he rears back to charge, when a weak point opens on his
  // chest. So the fight is: survive him, wait for the wind-up, and land the
  // shot. Miss it and he smashes through your barricade.
  //
  // That's the same tension a quick-time event goes for, except you answer it
  // with the gun you've been using all night rather than a prompt.
  // ---------------------------------------------------------------------------
  boss: {
    name: 'THE RESELLER',

    // He shows up on every Nth night, part way through.
    everyNights: 3,
    arrivesAtProgress: 0.22,

    // Health grows with the night he appears on.
    healthPerNight: 85,
    sizeScale: 2.6,

    advanceSpeed: 15,
    chargeSpeed: 135,

    // THE ENTRANCE. He comes from BEHIND: a stockroom door in the back wall
    // rattles, bursts open, and he steps out into the lane at the very back of
    // the floor, behind the horde. He never walks through the crowd.
    doorX: 350,
    // How far behind the back row of scalpers his feet are. Scalpers can never
    // stand further back than walkTopY, so this keeps him strictly behind them.
    laneBehindCrowd: 7,
    doorRattleSeconds: 2.0,
    // Out of the door he walks this far left before he starts his advance.
    exitWalkDistance: 55,

    // Once the wall is down he heads for the machine; at the glass he counts as
    // this many scalpers buying packs.
    raidBuyerCount: 3,

    // How much of an ordinary shot gets through his plating. Low on purpose:
    // chipping him down is not the plan.
    armorDamageFactor: 0.16,

    // THE TELEGRAPH.
    // He rears back this often, and the window stays open this long. Landing
    // enough damage on the weak point in that time interrupts the charge.
    windupEverySeconds: 6.5,
    windupSeconds: 1.7,
    windupSecondsEnraged: 1.1,

    // Weak point hits are worth this many ordinary hits.
    weakPointMultiplier: 4,

    // Damage that has to land on the weak point within one window to stop him.
    interruptDamage: 45,

    // How long he's face-down and fully vulnerable after being interrupted.
    staggerSeconds: 2.4,

    // What a completed charge does to your barricade, and what he does to it
    // once he's standing there chewing.
    slamDamage: 70,
    attackDamagePerSecond: 20,

    // He calls in help while advancing.
    summonEverySeconds: 7.5,
    summonCount: 2,

    // Below this much health he's enraged: shorter windows, more summons.
    enragedAtHealthFraction: 0.5,

    // Paid on top of the night's wages for putting him down.
    bounty: 260,
  },

  // ---------------------------------------------------------------------------
  // BARRICADE TECH
  //
  // Things you bolt to the wall instead of to yourself. Every one of them
  // works while you're looking somewhere else, which is the point: your
  // attention is the scarcest thing you have, and this is how you buy some.
  //
  // Unlike hires, none of these draw wages — you pay once. They're the
  // long-term investment the crew isn't.
  // ---------------------------------------------------------------------------
  tech: {
    // A gun mounted on top of the wall. Fires on its own, slowly, forever.
    turret: {
      name: 'WALL TURRET',
      blurb: 'AUTO-FIRES OVER THE WALL',
      maxLevel: 3,
      baseCost: 240,
      costGrowth: 180,

      damage: 9,
      fireIntervalSeconds: 0.85,
      range: 210,
      spreadDegrees: 5,
      bulletSpeed: 430,

      // Each level adds another gun along the top of the barricade.
      // They're spaced down its height so they cover different depths.
    },

    // Charges laid in the approach, on the far side of the wall.
    mines: {
      name: 'TRIP MINES',
      blurb: 'LAID IN THE APPROACH',
      maxLevel: 4,
      baseCost: 120,
      costGrowth: 80,

      // How many are laid at the start of each night, per level.
      perLevel: 2,

      damage: 55,
      blastRadius: 30,
      triggerRadius: 9,

      // A beat between being stepped on and going off, so you see it happen.
      fuseSeconds: 0.22,
    },

    // A drone that patches the wall while you fight.
    drone: {
      name: 'REPAIR DRONE',
      blurb: 'PATCHES THE WALL AS YOU FIGHT',
      maxLevel: 3,
      baseCost: 220,
      costGrowth: 160,

      // Barricade health restored per second, per level. Deliberately slow:
      // it should outlast a trickle, not a crowd.
      repairPerSecond: 2.2,

      // It will not rebuild a wall that has already fallen. Once it's down,
      // it's down until morning.
      hoverSpeed: 26,
    },
  },

  // ---------------------------------------------------------------------------
  // HIRED HELP
  //
  // Guards you interview and take on. They hold a post and shoot on their own.
  //
  // The tension is the wages: they cost money up front AND every night after,
  // so a big crew eats the paycheck that would have bought you upgrades. Hire
  // too many and you can't afford to keep them.
  // ---------------------------------------------------------------------------
  help: {
    maxHires: 4,

    // The first interview is cheap; each one after costs more, because good
    // people are harder to find at 2am.
    hireBaseCost: 170,
    hireCostGrowth: 130,

    // Paid out of every night's wages, per guard, forever.
    wagePerNight: 42,

    // They're worse shots than you: less damage, slower, sloppier. They're
    // extra bodies, not a replacement for playing well.
    damage: 7,
    fireIntervalSeconds: 0.62,
    // Far enough that a guard posted at the back of the floor can still cover
    // the barricade. Any shorter and the rear posts never fire.
    range: 175,
    bulletSpeed: 380,
    spreadDegrees: 7,

    // How long after spotting someone before they open fire, so a fresh
    // target isn't hit the instant it walks into range.
    reactionSeconds: 0.25,
  },

  // ---------------------------------------------------------------------------
  // GAME OVER
  // ---------------------------------------------------------------------------
  gameOver: {
    // A short pause before the restart works, so the click you were firing
    // with doesn't skip straight past the screen you just earned.
    restartDelaySeconds: 1.2,
  },

  // ---------------------------------------------------------------------------
  // JUICE
  //
  // None of this changes what the game DOES. It changes how it feels to do it.
  //
  // A bullet already took health off a scalper before any of this existed.
  // What it didn't do was tell you, in the half-second after you pulled the
  // trigger, that something happened. Screen shake, sparks, knockback and a
  // muzzle flash are all answers to "did that connect?" — and answering that
  // instantly is most of what makes shooting feel good.
  // ---------------------------------------------------------------------------
  juice: {
    // SCREEN SHAKE. Amounts stack up and then drain away.
    shakeMax: 7,
    shakeDecayPerSecond: 16,

    shakeOnBulletHit: 0.35,
    shakeOnWeakPointHit: 2.4,
    shakeOnScalperDeath: 1.1,
    shakeOnBossSlam: 6,
    shakeOnExplosion: 4,
    shakeOnBarricadeBreak: 7,

    // KNOCKBACK. A shot shoves them backwards briefly, which is what makes a
    // shotgun feel like a shotgun rather than a fast pistol.
    knockbackPerHit: 0.9,
    knockbackMax: 7,
    knockbackDecayPerSecond: 26,

    // MUZZLE FLASH — brief, because a long one just looks like a lamp.
    muzzleFlashSeconds: 0.045,

    // PARTICLES. Capped so a bad moment can't drag the frame rate down.
    maxParticles: 380,
    sparksPerHit: 4,
    cardsPerDeath: 7,
    splintersPerBarricadeHit: 3,
    smokePerExplosion: 14,
  },

  // ---------------------------------------------------------------------------
  // GAME LOOP
  // maxDeltaSeconds stops the game lurching if you tab away and come back —
  // without it, the game would try to catch up on all the missed time at once.
  // ---------------------------------------------------------------------------
  loop: {
    maxDeltaSeconds: 0.05,
  },

  // ---------------------------------------------------------------------------
  // DEBUG
  // Set showDebug to false to hide the corner readouts.
  // ---------------------------------------------------------------------------
  debug: {
    showDebug: false,
    fpsSampleSeconds: 0.5,
    buildLabel: 'WEAPONS + RELOAD',

    // Shows your exact position on screen. Handy while testing movement.
    showPosition: true,

    // Shows how many bullets are alive right now. If this number climbs and
    // never comes back down, bullets aren't being cleaned up properly.
    showBulletCount: true,

    // Shows how many scalpers are on the floor.
    showScalperCount: true,

  },
};
