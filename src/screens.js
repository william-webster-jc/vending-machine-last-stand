// =============================================================================
// screens.js — Every full-screen menu: title, instructions, options, pause, shop, game over,
// night survived and the developer panel.
// =============================================================================

import { CONFIG } from './config.js';
import { getDevRows } from './dev.js';
import { drawTitleScene } from './title-art.js';
import { getShopRows } from './shop.js';
import { drawText, drawTextWithShadow } from './font.js';
import { drawMenu, getMenuRowBox } from './menu.js';
import { getDifficulty } from './settings.js';
import { getNightProgress } from './night.js';
import { getWeapon } from './weapons.js';
import { getPrimaryKey, keyLabel } from './keybindings.js';
import { PAUSE_MENU, PAUSE_MENU_TOP_Y, PAUSE_MENU_ROW_HEIGHT, getDevRowBox, getTitleMenu, getTitleMenuLayout, getOptionsMenuItems, getOptionsMenuLayout, getShopRowBox, getShopColumnLength } from './layout.js';


// Menu screens get their own backdrop — a checked field, like the reference —
// rather than a dimmed view of the mall. A menu should read as a menu, not as
// the game with the lights turned down.
function drawMenuBackdrop(ctx) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;
  const tile = 12;

  ctx.fillStyle = c.menuBackdrop;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = c.menuBackdropAlt;
  for (let y = 0; y < height; y += tile) {
    for (let x = 0; x < width; x += tile) {
      if ((x / tile + y / tile) % 2 === 0) {
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }
}

// The developer panel. Deliberately plain and unlovely — it's a workbench,
// not part of the game, and it should never be mistaken for one.
export function drawDevPanel(ctx, world) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;

  ctx.fillStyle = 'rgba(6, 10, 18, 0.94)';
  ctx.fillRect(0, 0, width, height);

  drawText(ctx, 'DEVELOPER PANEL', width / 2, 8, {
    color: c.debugText,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'center',
  });

  drawText(ctx, 'NOTHING HERE IS EARNED', width / 2, 18, {
    color: c.gameOverDim,
    align: 'center',
  });

  const rows = getDevRows(world, world.profile);

  rows.forEach((row, index) => {
    const box = getDevRowBox(index);
    const selected = index === world.menuIndex;

    if (selected) {
      ctx.fillStyle = c.debugText;
      ctx.fillRect(box.x - 2, box.y - 1, box.width + 4, box.height);
    }

    drawText(ctx, row.label, box.x, box.y + 1, {
      color: selected ? '#0a1208' : c.menuItem,
    });

    if (row.value) {
      drawText(ctx, row.value, box.x + box.width, box.y + 1, {
        color: selected ? '#0a1208' : c.cash,
        align: 'right',
      });
    }
  });

  drawText(ctx, 'LEFT/RIGHT CHANGE   ENTER APPLY   F1 CLOSE', width / 2, height - 12, {
    color: c.gameOverHint,
    align: 'center',
  });
}

// Paused mid-shift. Drawn over the frozen scene rather than replacing it, so
// you can still see exactly what you're going back to. Shows the numbers you
// would otherwise have to unpause to check, plus a controls reminder.
export function drawPauseScreen(ctx, world) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;

  ctx.fillStyle = c.gameOverVeil;
  ctx.fillRect(0, 0, width, height);

  drawText(ctx, 'PAUSED', width / 2, 22, {
    color: c.titleMain,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 3,
    align: 'center',
  });

  const progress = getNightProgress(world);
  const secondsLeft = Math.max(0, Math.ceil(CONFIG.night.durationSeconds * (1 - progress)));
  const wallPercent = Math.max(0, Math.ceil((world.barricade.health / world.barricade.maxHealth) * 100));
  const weapon = getWeapon(world.guard.weaponId);

  drawText(ctx, `NIGHT ${world.day}`, width / 2, 50, {
    color: c.gameOverText,
    bold: true,
    align: 'center',
  });

  // A status plate: two columns of label / value.
  const plateX = 66;
  const plateY = 62;
  const plateWidth = width - plateX * 2;
  ctx.fillStyle = c.inkOutline;
  ctx.fillRect(plateX - 1, plateY - 1, plateWidth + 2, 38);
  ctx.fillStyle = c.hudPanel;
  ctx.fillRect(plateX, plateY, plateWidth, 36);
  ctx.fillStyle = c.titleMain;
  ctx.fillRect(plateX, plateY, plateWidth, 1);

  const leftValueX = plateX + plateWidth / 2 - 8;
  const rightValueX = plateX + plateWidth - 6;
  const rows = [
    [['SUNRISE IN', `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`],
      ['CASH', `${world.profile.cash}`]],
    [['BARRICADE', `${wallPercent}%`], ['STOPPED', `${world.scalpersStopped}`]],
    [['GUN', weapon.name || weapon.id], ['PACKS LEFT', `${world.machine.packsRemaining}`]],
  ];
  rows.forEach(([left, right], index) => {
    const y = plateY + 5 + index * 10;
    drawText(ctx, left[0], plateX + 6, y, { color: c.gameOverDim });
    drawText(ctx, left[1], leftValueX, y, { color: c.hudValue, bold: true, align: 'right' });
    drawText(ctx, right[0], plateX + plateWidth / 2 + 4, y, { color: c.gameOverDim });
    drawText(ctx, right[1], rightValueX, y, { color: c.cash, bold: true, align: 'right' });
  });

  drawMenu(
    ctx,
    PAUSE_MENU.map((label) => ({ label })),
    PAUSE_MENU_TOP_Y,
    world.menuIndex,
    PAUSE_MENU_ROW_HEIGHT,
  );

  drawText(ctx, "ABANDONING ENDS THE WHOLE RUN", width / 2, 158, {
    color: c.cashShort,
    align: 'center',
  });

  // Reminder uses the player's real (possibly remapped) keys.
  const keys = ['moveUp', 'moveLeft', 'moveDown', 'moveRight']
    .map((action) => keyLabel(getPrimaryKey(action))).join('');
  drawText(ctx, `${keys} MOVE   CLICK FIRE   ${keyLabel(getPrimaryKey('reload'))} RELOAD   1-5 GUN`, width / 2, 172, {
    color: c.gameOverDim,
    align: 'center',
  });
  drawText(ctx, 'ESC OR START TO RESUME', width / 2, 190, {
    color: c.gameOverHint,
    align: 'center',
  });
}

export function drawTitleScreen(ctx, world) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  // The box art fills the whole screen; the logo and menu sit on top of it.
  drawTitleScene(ctx, performance.now() / 1000);

  drawTitleLogo(ctx, width);
  drawTitleMenu(ctx, world, width);
}

// The logo, in the DOOM manner: heavy letters, a hard black keyline, and a
// drop shadow offset down-right so it looks stamped onto the art rather than
// printed over it.
function drawTitleLogo(ctx, width) {
  const c = CONFIG.colors;

  // A dark plate behind it, so the lettering survives the glow underneath.
  ctx.fillStyle = 'rgba(6, 7, 12, 0.78)';
  ctx.fillRect(0, 0, width, 50);
  ctx.fillStyle = c.gameOverTitle;
  ctx.fillRect(0, 50, width, 1);

  drawTextWithShadow(ctx, 'LAST STAND', width / 2, 19, {
    color: c.gameOverTitle,
    shadowColor: '#3a0a10',
    outlineColor: c.inkOutline,
    bold: true,
    scale: 4,
    align: 'center',
  });

  // Drawn AFTER the big title: its outline and drop shadow used to paint over the
  // bottom of these letters (QA: "VENDING" read as "UENNTNG").
  drawText(ctx, 'VENDING MACHINE', width / 2, 2, {
    color: '#c8ccd6',
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });
}

// The menu sits low and right, clear of the hero, on its own dark band.
function drawTitleMenu(ctx, world, width) {
  const c = CONFIG.colors;

  // Semi-transparent, so the horde's silhouettes still show through behind
  // the menu rather than being cut off by a hard band.
  const items = getTitleMenu();
  const { topY, rowHeight } = getTitleMenuLayout(items.length);

  ctx.fillStyle = 'rgba(6, 7, 12, 0.6)';
  ctx.fillRect(0, topY - 5, width, CONFIG.screen.height);

  drawMenu(ctx, items, topY, world.menuIndex, rowHeight);
}

const INSTRUCTION_LINES = [
  ['', ''],
  ['YOU ARE MALL SECURITY ON THE NIGHT SHIFT.', ''],
  ['CARD SCALPERS COME FROM THE RIGHT TO BUY', ''],
  ['OUT THE VENDING MACHINE. HOLD THEM OFF', ''],
  ['UNTIL THE SUN COMES UP.', ''],
  ['', ''],
  ['WASD / ARROWS', 'MOVE'],
  ['MOUSE', 'AIM'],
  ['HOLD LEFT CLICK', 'FIRE'],
  ['', ''],
  ['THE BARRICADE IS YOUR HEALTH BAR.', ''],
  ['WHEN IT FALLS THEY WALK TO THE MACHINE -', ''],
  ['CLEAR THEM OFF IT AND YOU SURVIVE ANYWAY.', ''],
  ['', ''],
  ['DAMAGE TO THE WALL CARRIES TO TOMORROW.', ''],
];

export function drawInstructionsScreen(ctx) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  drawMenuBackdrop(ctx);

  drawText(ctx, 'INSTRUCTIONS', width / 2, 14, {
    color: c.titleMain,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });

  INSTRUCTION_LINES.forEach(([text, value], index) => {
    const y = 38 + index * 10;
    if (!text) return;

    // Lines with a value are control bindings, so they get two columns.
    if (value) {
      drawText(ctx, text, 150, y, { color: c.menuItemSelected, align: 'right' });
      drawText(ctx, value, 162, y, { color: c.menuItem });
    } else {
      drawText(ctx, text, width / 2, y, { color: c.menuItem, align: 'center' });
    }
  });

  drawText(ctx, 'ESC OR ENTER TO GO BACK', width / 2, 198, {
    color: c.gameOverHint,
    align: 'center',
  });
}

export function drawOptionsScreen(ctx, world) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;

  drawMenuBackdrop(ctx);

  drawText(ctx, 'OPTIONS', width / 2, 22, {
    color: c.titleMain,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });

  const items = getOptionsMenuItems();
  const { topY, rowHeight } = getOptionsMenuLayout(items.length);
  drawMenu(ctx, items, topY, world.menuIndex, rowHeight);

  // The blurb under the list explains whichever row you're sitting on.
  const blurb = (items[world.menuIndex] && items[world.menuIndex].blurb) || '';

  // The description sits BELOW the last row, worked out from where that row
  // actually is rather than from a number typed in here. Adding the volume
  // row pushed the menu down into a hardcoded 158 and the two overlapped —
  // measuring from the list means that can't happen again.
  const lastRow = getMenuRowBox(items.length - 1, topY, rowHeight);
  const blurbY = lastRow.y + lastRow.height + 9;

  drawText(ctx, blurb, width / 2, blurbY, { color: c.gameOverDim, align: 'center' });

  drawText(ctx, 'LEFT / RIGHT OR CLICK TO CHANGE', width / 2, 186, {
    color: c.gameOverHint,
    align: 'center',
  });
  drawText(ctx, 'ESC TO GO BACK', width / 2, 198, {
    color: c.gameOverDim,
    align: 'center',
  });
}

// The shop. Spend the night's pay before clocking on again.
//
// Every row is worked out by shop.js, not here — so what the screen shows and
// what a purchase actually does can never drift apart.
export function drawShopScreen(ctx, world) {
  const { width } = CONFIG.screen;
  const c = CONFIG.colors;
  const profile = world.profile;

  ctx.fillStyle = c.shopVeil;
  ctx.fillRect(0, 0, width, CONFIG.screen.height);

  drawText(ctx, 'SUPPLY RUN', width / 2, 2, {
    color: c.titleMain,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });

  drawText(ctx, `DAY ${profile.day}`, 30, 18, {
    color: c.gameOverDim,
    outlineColor: c.inkOutline,
  });

  // You only find out someone walked when you get here, because that's when
  // payroll actually ran.
  if (world.someoneQuit) {
    drawText(ctx, 'COULDNT MAKE PAYROLL - A GUARD QUIT', width / 2, 18, {
      color: c.cashShort,
      align: 'center',
    });
  }
  drawText(ctx, `CASH ${profile.cash}`, width - 30, 18, {
    color: c.cash,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'right',
  });

  const rows = getShopRows(profile);
  rows.forEach((row, index) => drawShopRow(ctx, row, index, world, rows.length));

  const lastRow = getShopRowBox(getShopColumnLength(rows.length) - 1, rows.length);

  // The selected row's description gets its own line under the list. With
  // fourteen rows there is no space to put it beside a name — it collided
  // with the longer ones — and one line that changes as you move is easier
  // to read than fourteen crammed ones anyway.
  const selected = rows[world.hoveredShopRow];
  if (selected) {
    drawText(ctx, selected.detail, width / 2, lastRow.y + 13, {
      color: c.shopBlurb,
      align: 'center',
    });
  }

  drawText(ctx, `CLICK TO BUY    ENTER - START NIGHT ${profile.day}`, width / 2, lastRow.y + 23, {
    color: c.gameOverHint,
    outlineColor: c.inkOutline,
    align: 'center',
  });
}

function drawShopRow(ctx, row, index, world, rowCount) {
  const c = CONFIG.colors;
  const box = getShopRowBox(index, rowCount);
  const isSelected = world.hoveredShopRow === index;

  // Selected rows sit on a bright bar; the rest on the dark panel. Same idea
  // as the menus — a solid block of colour reads instantly.
  ctx.fillStyle = c.shopPanelEdge;
  ctx.fillRect(box.x - 1, box.y - 1, box.width + 2, box.height + 2);
  ctx.fillStyle = isSelected ? c.menuHighlightBar : c.shopPanel;
  ctx.fillRect(box.x, box.y, box.width, box.height);

  const nameColor = isSelected ? '#ffffff' : row.maxed ? c.shopMaxed : c.shopName;
  const detailColor = isSelected ? '#ffd8e8' : c.shopBlurb;

  // The number you'd press for this row.
  drawText(ctx, `${index + 1}`, box.x + 3, box.y + 1, {
    color: isSelected ? '#ffffff' : c.gameOverDim,
    outlineColor: c.inkOutline,
  });

  // With thirteen rows there's no room for a second line on every one, so
  // the detail moves inline beside the name and only the SELECTED row shows
  // it in full underneath.
  drawText(ctx, row.name, box.x + (index >= 9 ? 21 : 17), box.y + 2, {
    color: nameColor,
    outlineColor: c.inkOutline,
    bold: true,
  });



  // Price on the right, red when you can't afford it.
  const priceX = box.x + box.width - 4;
  const priceText = row.maxed ? row.maxedLabel : `${row.cost}`;
  const priceColor = row.maxed
    ? c.shopMaxed
    : row.affordable
      ? c.cash
      : c.cashShort;

  drawText(ctx, priceText, priceX, box.y + 2, {
    color: isSelected && !row.maxed ? '#ffffff' : priceColor,
    outlineColor: c.inkOutline,
    bold: true,
    align: 'right',
  });
}

// The screen you earn by losing.
//
// It's drawn OVER the frozen scene rather than replacing it, so you can still
// see the crowd standing around your emptied machine. Being shown exactly how
// you lost lands better than a blank screen does.
export function drawGameOverScreen(ctx, world) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;
  const stats = world.finalStats;

  ctx.fillStyle = c.gameOverVeil;
  ctx.fillRect(0, 0, width, height);

  drawText(ctx, 'GAME OVER', width / 2, 50, {
    color: c.gameOverTitle,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });

  drawText(ctx, 'THEY BOUGHT OUT THE MACHINE', width / 2, 76, {
    color: c.gameOverText,
    align: 'center',
  });

  drawStatLines(ctx, [
    ['SCALPERS STOPPED', `${stats.scalpersStopped}`],
    ['YOU LASTED', formatDuration(stats.secondsSurvived)],
    ['STILL ON THE FLOOR', `${stats.scalpersOnFloor}`],
    ['BARRICADE', stats.barricadeHeld ? 'HELD' : 'BREACHED'],
  ]);

  // The prompt only appears once restarting actually works, so it never
  // invites a press the game is going to ignore.
  if (world.gameOverCountdown <= 0) {
    drawText(ctx, 'PRESS ANY KEY TO WORK ANOTHER NIGHT', width / 2, 172, {
      color: c.gameOverHint,
      align: 'center',
    });
  }
}

// The screen you earn by surviving until sunrise.
export function drawNightSurvivedScreen(ctx, world) {
  const { width, height } = CONFIG.screen;
  const c = CONFIG.colors;
  const stats = world.finalStats;

  ctx.fillStyle = c.sunriseVeil;
  ctx.fillRect(0, 0, width, height);

  drawText(ctx, 'NIGHT SURVIVED', width / 2, 50, {
    color: c.sunriseTitle,
    outlineColor: c.inkOutline,
    bold: true,
    scale: 2,
    align: 'center',
  });

  drawText(ctx, `THE SUN IS UP. SHIFT ${world.day} IS OVER.`, width / 2, 76, {
    color: c.gameOverText,
    align: 'center',
  });

  // The payslip, itemised, so you can see exactly what playing well earned.
  const payLines = world.payslip.lines.map(([label, amount]) => [label, `${amount}`]);
  // Perks, card sets and bonuses can add many lines (QA: eleven lines pushed the
  // total off the bottom and the prompt over the list), so a long slip is
  // packed tighter and starts higher.
  const firstY = payLines.length > 6 ? 88 : STAT_FIRST_LINE_Y;
  const spacing = Math.min(STAT_LINE_SPACING, Math.floor((190 - firstY) / (payLines.length + 1)));
  drawStatLines(ctx, payLines, firstY, spacing);

  const totalY = firstY + payLines.length * spacing + (spacing < STAT_LINE_SPACING ? 4 : 6);
  drawText(ctx, `TONIGHT'S PAY`, STAT_LABEL_RIGHT, totalY, {
    color: c.cash,
    align: 'right',
  });
  drawText(ctx, `${world.payslip.total}`, STAT_VALUE_LEFT, totalY, {
    color: c.cash,
  });

  if (world.gameOverCountdown <= 0) {
    drawText(ctx, 'PRESS ANY KEY TO COLLECT', width / 2, Math.max(176, totalY + 13), {
      color: c.gameOverHint,
      align: 'center',
    });
  }
}

// Labels and values in two tidy columns.
//
// Centring each whole line individually — the obvious first attempt — makes
// the columns wander, because a longer value drags its label leftward. Pinning
// the labels' right edge and the values' left edge to fixed positions instead
// keeps them in line whatever they say.
const STAT_LABEL_RIGHT = 206;

const STAT_VALUE_LEFT = 218;

const STAT_FIRST_LINE_Y = 100;

const STAT_LINE_SPACING = 12;

function drawStatLines(ctx, lines, firstY = STAT_FIRST_LINE_Y, spacing = STAT_LINE_SPACING) {
  const color = CONFIG.colors.gameOverDim;

  lines.forEach(([label, value], index) => {
    const y = firstY + index * spacing;

    drawText(ctx, label, STAT_LABEL_RIGHT, y, { color, align: 'right' });
    drawText(ctx, value, STAT_VALUE_LEFT, y, { color });
  });
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
