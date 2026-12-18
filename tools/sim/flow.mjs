// flow.mjs — everything a bot does that is NOT shooting: pressing START,
// clicking through the payslip, shopping, and dismissing any full-screen
// feature screen another agent adds (perk drafts, briefings, events...).
//
// DESIGN RULE: this file must never need to know about a specific feature
// screen. Unknown screens get a rotating set of "continue" inputs — Enter,
// the digit 1, a click in the middle, an arrow plus Enter — which is what a
// patient human tries. If nothing works for 20 sim-seconds the harness reports
// a softlock, and from then on this file tries progressively wilder inputs.
import { CONFIG } from '../../src/config.js';
import { GAME_STATE, getFeatureScreenId } from '../../src/world.js';
import { getShopRows } from '../../src/shop.js';
import { HUMAN_SHOP, chooseDraftPerk } from './policy.mjs';

// Found by experiment (see docs/BALANCE_TARGETS.md): with ~350 cash after
// night one, damage and fire-rate upgrades beat every other purchase for
// surviving night two, so a smart shopper buys those before big-ticket items.
const SHOP_PRIORITY = {
  sensible: ['repair', 'damage', 'reinforce', 'firerate', 'weapon:shotgun', 'tech:turret', 'ammobelt',
    'weapon:uzi', 'tech:drone', 'boots', 'tech:mines', 'weapon:railgun', 'hire', 'weapon:grenades'],
  optimal: ['repair', 'damage', 'firerate', 'damage', 'reinforce', 'firerate', 'weapon:shotgun', 'tech:turret',
    'weapon:railgun', 'tech:drone', 'ammobelt', 'weapon:grenades', 'weapon:uzi', 'tech:mines', 'boots', 'hire'],
};

// Optimal shoppers will wait a night rather than buy filler when the next
// big item is nearly affordable.
const SAVE_UP_WITHIN = 150;
SHOP_PRIORITY.human = HUMAN_SHOP.human;
SHOP_PRIORITY.expert = HUMAN_SHOP.expert;

export function createFlow(bot, skill, rng, options = {}) {
  const memory = {
    frame: 0,
    lastState: null,
    shopAttempts: {},
    shopQuiet: 0,
    pokeIndex: 0,
    screensSeen: {},
    purchases: {},
    cashSpent: 0,
    cashGranted: 0,
  };

  const centre = { x: CONFIG.screen.width / 2, y: CONFIG.screen.height / 2 };

  // A rotating set of "please continue" inputs. `wild` adds the odd ones.
  function poke(wild) {
    const k = memory.pokeIndex++;
    const basic = [
      () => bot.pressConfirm(),
      () => bot.pressDigit(1),
      () => bot.clickAt(centre.x, centre.y),
      () => { bot.pressMenu('menuRight'); bot.pressConfirm(); },
    ];
    const odd = [
      () => bot.pressMenu('menuDown'),
      () => bot.pressDigit(2),
      () => bot.pressDigit(3),
      () => bot.clickAt(centre.x, centre.y + 40),
      () => bot.clickAt(centre.x - 60, centre.y),
      () => bot.clickAt(centre.x + 60, centre.y),
      () => bot.pressMenu('back'),
    ];
    const list = wild ? basic.concat(odd) : basic;
    list[k % list.length]();
  }

  // --- the shop ------------------------------------------------------------
  function chooseShopRow(profile) {
    const rows = getShopRows(profile).map((row, index) => ({ row, index }));
    const open = rows.filter(({ row }) => !row.maxed && (memory.shopAttempts[row.id] || 0) < 2
      && !(row.id === 'repair' && memory.skipRepair)
      && !(options.shopBan || []).some((ban) => row.id === ban || row.id.startsWith(ban)));

    if (skill.shopping === 'random') {
      const affordable = open.filter(({ row }) => row.affordable);
      if (affordable.length === 0 || rng.chance(0.25)) return null; // sometimes just leaves with cash
      return rng.pick(affordable);
    }

    // The wish list walks the priority order; an id that appears twice means
    // "the second level of this comes later", so upgrades interleave.
    const levelOf = (id) => (id.startsWith('tech:') ? profile.techLevels[id.slice(5)] : profile.upgradeLevels[id]) || 0;
    const seen = {};
    const order = [];
    for (const id of SHOP_PRIORITY[skill.shopping]) {
      seen[id] = (seen[id] || 0) + 1;
      if (id === 'repair' || id.startsWith('weapon:') || id.startsWith('tactics:') || id === 'hire' || levelOf(id) < seen[id]) order.push(id);
    }
    const rank = ({ row }) => {
      const at = order.indexOf(row.id);
      return at >= 0 ? at : order.length + 1; // unknown (feature) rows come last
    };
    const sorted = open.slice().sort((a, b) => rank(a) - rank(b));

    for (const entry of sorted) {
      if (entry.row.affordable) return entry;
      const gap = entry.row.cost - profile.cash;
      if ((skill.shopping === 'optimal' || skill.shopping === 'expert') && entry.row.id !== 'repair' && rank(entry) < order.length && gap <= SAVE_UP_WITHIN) {
        return null; // save up for it
      }
    }
    return null;
  }

  function shopStep(world, profile) {
    if (memory.frame % 4 !== 0) return;
    const choice = chooseShopRow(profile);
    if (!choice) {
      bot.pressConfirm(); // start the next night
      return;
    }
    const cashBefore = profile.cash;
    memory.shopAttempts[choice.row.id] = (memory.shopAttempts[choice.row.id] || 0) + 1;
    bot.pressDigit(choice.index + 1);
    memory.pendingPurchase = { id: choice.row.id, cashBefore };
  }

  // Called each frame after the game has had a chance to react, to book purchases.
  function settlePurchase(profile) {
    const pending = memory.pendingPurchase;
    if (!pending) return;
    memory.pendingPurchase = null;
    const spent = pending.cashBefore - profile.cash;
    if (spent > 0) {
      memory.cashSpent += spent;
      memory.purchases[pending.id] = (memory.purchases[pending.id] || 0) + 1;
    }
  }

  return {
    memory,

    // Returns true if this frame was a menu frame (so the caller skips combat).
    // `stuckSeconds` is how long the whole game has looked frozen.
    step(world, profile, stuckSeconds) {
      memory.frame++;
      const state = world.state;
      const wild = stuckSeconds > 20;

      if (state !== memory.lastState) {
        memory.lastState = state;
        memory.shopAttempts = {};
        memory.pokeIndex = 0;
        memory.skipRepair = rng.chance(skill.skipsRepairChance);
        // Drill mode: a free allowance each shop visit, so bots can reach (and
        // be measured on) the late nights and the boss.
        if (state === GAME_STATE.SHOP && options.grantCash) {
          profile.cash += options.grantCash;
          memory.cashGranted += options.grantCash;
        }
        memory.screensSeen[state] = (memory.screensSeen[state] || 0) + 1;
      }
      settlePurchase(profile);

      if (state === GAME_STATE.PLAYING) return false;

      bot.state.fire = false;
      bot.aimAt(centre.x, 8); // out of the way of any menu rows

      if (state === GAME_STATE.TITLE) {
        if (memory.frame % 10) return true;
        if (world.menuIndex !== 0) bot.pressMenu('menuUp');
        else bot.pressConfirm();
      } else if (state === GAME_STATE.NIGHT_SURVIVED || state === GAME_STATE.GAME_OVER) {
        if (memory.frame % 6 === 0) bot.pressConfirm();
      } else if (state === GAME_STATE.SHOP) {
        shopStep(world, profile);
        if (wild && memory.frame % 30 === 0) poke(true);
      } else if (state === GAME_STATE.PAUSED || state === GAME_STATE.OPTIONS
        || state === GAME_STATE.INSTRUCTIONS || state === GAME_STATE.DEV_PANEL) {
        if (memory.frame % 10 === 0) bot.pressMenu('back');
      } else if (skill.perkPolicy && getFeatureScreenId(state) === 'perks.draft'
        && world.screenData && world.screenData.choices && world.screenData.takenIndex < 0) {
        // Read the three cards and take the best by our own scoring.
        if (memory.frame % 12 === 0 && world.screenData.age > 0.5) {
          bot.pressDigit(chooseDraftPerk(world.screenData.choices, profile, skill, rng) + 1);
        }
      } else {
        // A feature screen, or something we have never heard of.
        if (memory.frame % 12 === 0) poke(wild);
      }
      return true;
    },

    screenIdOf: (state) => getFeatureScreenId(state),
  };
}
