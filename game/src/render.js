// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Flat shapes and canvas text.
import {
  CROPS, CAN_UPGRADES, DAYS_PER_SEASON, ENERGY, FERTILIZER, FIELD, FONT,
  GRID, PALETTE, SEASONS, SEASON_COLORS, WEATHER,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_H = 56;
const CAL_H = 44;
const BOTTOM_Y = 566;

function stageOf(bed) {
  if (bed.crop < 0) return -1;
  return Math.min(3, Math.floor(bed.growth * 4));
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}|${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawSky(state) {
    const colors = SEASON_COLORS[Math.min(state.season, SEASON_COLORS.length - 1)];
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, colors.skyTop);
    grad.addColorStop(0.55, colors.sky);
    grad.addColorStop(1, colors.ground);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun, peeking in from the left margin of the garden.
    context.fillStyle = '#fff3b0';
    circle(45, 140, 26);
    context.fillStyle = '#ffe066';
    circle(45, 140, 20);
  }

  function drawRain(time) {
    context.strokeStyle = 'rgba(180, 210, 255, 0.55)';
    context.lineWidth = 2;
    context.beginPath();
    for (let index = 0; index < 40; index += 1) {
      const x = (index * 97 + Math.floor(time / 12)) % 1320 - 20;
      const y = (index * 53 + Math.floor(time / 7)) % 720;
      context.moveTo(x, y);
      context.lineTo(x - 8, y + 22);
    }
    context.stroke();
  }

  function drawCrop(bed, x, y) {
    const crop = CROPS[bed.crop];
    const stage = stageOf(bed);
    const cx = x + GRID.w / 2;
    const cy = y + GRID.h / 2;
    if (stage === 0) {
      context.fillStyle = '#3a2a18';
      circle(cx - 24, cy + 8, 4);
      circle(cx, cy + 12, 4);
      circle(cx + 24, cy + 8, 4);
      return;
    }
    if (stage === 1) {
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, cy + 18);
      context.lineTo(cx, cy - 6);
      context.stroke();
      context.fillStyle = crop.leaf;
      context.beginPath();
      context.ellipse(cx - 10, cy - 2, 10, 5, -0.5, 0, Math.PI * 2);
      context.ellipse(cx + 10, cy - 2, 10, 5, 0.5, 0, Math.PI * 2);
      context.fill();
      return;
    }
    if (stage === 2) {
      context.fillStyle = crop.leaf;
      circle(cx - 22, cy + 6, 16);
      circle(cx + 22, cy + 6, 16);
      circle(cx, cy - 8, 20);
      return;
    }
    // Ripe: the crop itself, drawn per type.
    context.fillStyle = crop.leaf;
    circle(cx - 26, cy + 10, 16);
    circle(cx + 26, cy + 10, 16);
    circle(cx, cy - 4, 20);
    context.fillStyle = crop.ripe;
    if (bed.crop === 0) {
      circle(cx - 14, cy - 2, 11);
      circle(cx + 12, cy - 8, 11);
      circle(cx + 2, cy + 12, 10);
    } else if (bed.crop === 1) {
      context.beginPath();
      context.moveTo(cx - 16, cy - 14);
      context.lineTo(cx - 6, cy + 26);
      context.lineTo(cx + 4, cy - 14);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(cx + 6, cy - 14);
      context.lineTo(cx + 16, cy + 26);
      context.lineTo(cx + 26, cy - 14);
      context.closePath();
      context.fill();
    } else if (bed.crop === 2) {
      circle(cx, cy + 2, 26);
      context.fillStyle = '#2f7d32';
      context.fillRect(cx - 3, cy - 30, 6, 12);
    } else {
      context.strokeStyle = '#2f7d32';
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(cx, cy + 26);
      context.lineTo(cx, cy - 26);
      context.stroke();
      for (let petal = 0; petal < 8; petal += 1) {
        const a = (petal / 8) * Math.PI * 2;
        context.fillStyle = crop.ripe;
        context.beginPath();
        context.ellipse(cx + Math.cos(a) * 20, cy - 26 + Math.sin(a) * 20, 11, 6, a, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#7a4a12';
      circle(cx, cy - 26, 13);
    }
    if (bed.fert) {
      context.fillStyle = '#fff176';
      text('✦', cx + 44, cy - 26, 20, '#fff176', 'center');
    }
  }

  function drawBeds(state) {
    for (let index = 0; index < state.beds.length; index += 1) {
      const bed = state.beds[index];
      const col = index % GRID.cols;
      const row = Math.floor(index / GRID.cols);
      const x = GRID.x + col * (GRID.w + GRID.gapX);
      const y = GRID.y + row * (GRID.h + GRID.gapY);
      context.fillStyle = bed.moist > 0.4 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(x, y, GRID.w, GRID.h, 10);
      context.fill();
      context.fillStyle = 'rgba(0,0,0,0.18)';
      for (let furrow = 1; furrow <= 3; furrow += 1) {
        context.fillRect(x + 10, y + (furrow * GRID.h) / 4 - 2, GRID.w - 20, 4);
      }
      if (bed.crop >= 0) drawCrop(bed, x, y);
      if (bed.crop >= 0 && bed.moist < 0.4) {
        // A dry bed asks for water.
        context.fillStyle = '#4fc3f7';
        context.beginPath();
        context.moveTo(x + GRID.w - 22, y + 16);
        context.quadraticCurveTo(x + GRID.w - 10, y + 30, x + GRID.w - 22, y + 44);
        context.quadraticCurveTo(x + GRID.w - 34, y + 30, x + GRID.w - 22, y + 16);
        context.fill();
      }
      if (bed.crop >= 0 && stageOf(bed) === 3) {
        context.strokeStyle = '#ffd94d';
        context.lineWidth = 3;
        roundRect(x + 3, y + 3, GRID.w - 6, GRID.h - 6, 8);
        context.stroke();
      }
    }
  }

  function drawPests(state, time) {
    let king = null;
    for (const pest of state.pests) {
      if (!pest.active) continue;
      if (pest.king) king = pest;
      const wobble = Math.sin(time / 160 + pest.x) * 2;
      context.fillStyle = pest.king ? '#5b2a86' : '#7a4a8a';
      const r = pest.king ? 30 : 15;
      context.beginPath();
      context.ellipse(pest.x, pest.y + wobble, r, r * 0.7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      circle(pest.x - r * 0.35, pest.y - r * 0.25 + wobble, 5);
      circle(pest.x + r * 0.35, pest.y - r * 0.25 + wobble, 5);
      context.fillStyle = '#222';
      circle(pest.x - r * 0.35, pest.y - r * 0.25 + wobble, 2.5);
      circle(pest.x + r * 0.35, pest.y - r * 0.25 + wobble, 2.5);
      if (pest.king) {
        context.fillStyle = '#ffd94d';
        context.beginPath();
        context.moveTo(pest.x - 22, pest.y - r - 4);
        context.lineTo(pest.x - 11, pest.y - r - 20);
        context.lineTo(pest.x, pest.y - r - 6);
        context.lineTo(pest.x + 11, pest.y - r - 20);
        context.lineTo(pest.x + 22, pest.y - r - 4);
        context.closePath();
        context.fill();
      }
    }
    if (king) {
      // Boss HP bar in the strip between the calendar and the beds.
      const barW = 420;
      const barX = (FIELD.width - barW) / 2;
      const barY = GRID.y - 14;
      text('GRUB KING', barX - 12, barY + 13, 15, '#e1bee7', 'right', 'bold');
      context.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(barX - 4, barY - 2, barW + 8, 16, 7);
      context.fill();
      context.fillStyle = '#3a1c4d';
      context.fillRect(barX, barY, barW, 12);
      context.fillStyle = '#b388ff';
      context.fillRect(barX, barY, Math.max(0, (barW * king.hp) / 30), 12);
      text(`${king.hp} HP`, barX + barW + 12, barY + 13, 15, '#e1bee7', 'left', 'bold');
    }
  }

  function drawGardener(state, time) {
    const g = state.gardener;
    const bob = Math.sin(time / 180) * 1.5;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(g.x, g.y + 24, 24, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Body: green apron.
    context.fillStyle = '#2e7d32';
    roundRect(g.x - 16, g.y - 6 + bob, 32, 30, 8);
    context.fill();
    // Head.
    context.fillStyle = '#f2c89b';
    circle(g.x, g.y - 20 + bob, 14);
    // Straw hat.
    context.fillStyle = '#e8c85a';
    context.beginPath();
    context.ellipse(g.x, g.y - 28 + bob, 22, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(g.x, g.y - 28 + bob, 11, Math.PI, 0);
    context.fill();
    // Watering can in hand, on the facing side.
    const dir = g.facing;
    const canX = g.x + dir * 22;
    const canY = g.y + 2 + bob;
    context.fillStyle = '#4fc3f7';
    roundRect(canX - 10, canY - 8, 22, 16, 4);
    context.fill();
    context.strokeStyle = '#4fc3f7';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(canX + dir * 10, canY - 2);
    context.lineTo(canX + dir * 24, canY - 12);
    context.stroke();
    context.fillStyle = '#0288d1';
    circle(canX + dir * 25, canY - 13, 4);
    // Water droplets while watering.
    if (g.watering > 0) {
      context.fillStyle = '#4fc3f7';
      for (let drop = 0; drop < 5; drop += 1) {
        const fall = ((time / 90 + drop * 7) % 26);
        circle(canX + dir * (26 + drop * 3), canY - 8 + fall, 3);
      }
    }
    // Spray mist while spraying pests.
    if (g.spraying > 0) {
      context.fillStyle = 'rgba(255,255,255,0.7)';
      for (let puff = 0; puff < 6; puff += 1) {
        circle(g.x + dir * (30 + puff * 12), g.y - 4 + Math.sin(puff * 2) * 6, 5);
      }
    }
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, HUD_H);
    context.fillStyle = PALETTE.hudDark;
    context.fillRect(0, HUD_H - 4, FIELD.width, 4);
    text('SUNPATCH GARDEN', 24, 36, 24, PALETTE.title, 'left', 'bold');
    context.fillStyle = PALETTE.coin;
    circle(300, 28, 12);
    text('$', 300, 33, 18, '#7a4a12', 'center', 'bold');
    text(`${state.coins}`, 320, 36, 26, PALETTE.text, 'left', 'bold');
    text(`SCORE ${state.score}`, 430, 36, 22, PALETTE.text, 'left');
    text(`DAY ${state.day}/${DAYS_PER_SEASON} · ${SEASONS[Math.min(state.season, SEASONS.length - 1)].toUpperCase()}`, 700, 36, 24, PALETTE.text, 'center', 'bold');
    // Energy bar.
    text('ENERGY', 900, 36, 18, PALETTE.muted, 'left', 'bold');
    context.fillStyle = '#0d2b16';
    context.fillRect(980, 16, 120, 22);
    context.fillStyle = PALETTE.energy;
    context.fillRect(980, 16, Math.max(0, (120 * state.energy) / ENERGY.max), 22);
    text(`${state.energy}/${ENERGY.max}`, 1110, 36, 20, PALETTE.text, 'left', 'bold');
    // Weather, right-aligned so it never runs off the edge.
    const weather = WEATHER[state.weather];
    text(weather.name.toUpperCase(), 1256, 36, 16, PALETTE.muted, 'right', 'bold');
    text(weather.name === 'Rainy' ? '🌧' : weather.name === 'Cloudy' ? '☁' : '☀', 1188, 36, 22, PALETTE.text, 'left');
  }

  function drawCalendar(state) {
    const y = HUD_H;
    context.fillStyle = 'rgba(20, 54, 30, 0.85)';
    context.fillRect(0, y, FIELD.width, CAL_H);
    const blockW = (FIELD.width - 48) / 4;
    for (let season = 0; season < 4; season += 1) {
      const x = 24 + season * blockW;
      const current = season === state.season;
      context.fillStyle = current ? '#2e6b3e' : 'rgba(255,255,255,0.08)';
      roundRect(x, y + 6, blockW - 8, CAL_H - 12, 6);
      context.fill();
      if (current) {
        context.strokeStyle = '#ffd94d';
        context.lineWidth = 2;
        roundRect(x, y + 6, blockW - 8, CAL_H - 12, 6);
        context.stroke();
      }
      text(SEASONS[season].toUpperCase(), x + 12, y + 24, 15, current ? '#fff3c4' : PALETTE.muted, 'left', 'bold');
      for (let day = 1; day <= DAYS_PER_SEASON; day += 1) {
        const tickX = x + 92 + (day - 1) * 18;
        const done = season < state.season || (season === state.season && day < state.day);
        const today = season === state.season && day === state.day;
        context.fillStyle = today ? '#ffd94d' : done ? '#7fae62' : 'rgba(255,255,255,0.25)';
        context.fillRect(tickX, y + 14, 12, 12);
      }
    }
  }

  function drawBottom(state) {
    context.fillStyle = 'rgba(20, 54, 30, 0.92)';
    context.fillRect(0, BOTTOM_Y, FIELD.width, FIELD.height - BOTTOM_Y);
    // Seed inventory.
    text('SEEDS  [1-4]', 24, BOTTOM_Y + 28, 16, PALETTE.muted, 'left', 'bold');
    for (let type = 0; type < CROPS.length; type += 1) {
      const crop = CROPS[type];
      const x = 24 + type * 132;
      const y = BOTTOM_Y + 40;
      context.fillStyle = state.selectedSeed === type ? '#3a6b46' : 'rgba(255,255,255,0.08)';
      roundRect(x, y, 122, 78, 8);
      context.fill();
      context.fillStyle = crop.ripe;
      circle(x + 20, y + 22, 10);
      text(crop.name, x + 38, y + 28, 17, PALETTE.text, 'left', 'bold');
      text(`x${state.seeds[type]} in hand`, x + 12, y + 54, 14, PALETTE.muted, 'left');
      text(`$${crop.cost} · sells $${crop.value}`, x + 12, y + 72, 13, PALETTE.muted, 'left');
    }
    // Harvest inventory.
    const hx = 580;
    text('HARVEST', hx, BOTTOM_Y + 28, 16, PALETTE.muted, 'left', 'bold');
    for (let type = 0; type < CROPS.length; type += 1) {
      const crop = CROPS[type];
      const x = hx + type * 78;
      context.fillStyle = crop.ripe;
      circle(x + 12, BOTTOM_Y + 62, 10);
      text(`x${state.harvested[type]}`, x + 28, BOTTOM_Y + 68, 17, PALETTE.text, 'left', 'bold');
      text(crop.name, x, BOTTOM_Y + 96, 12, PALETTE.muted, 'left');
    }
    // Tools and hints.
    const tx = 920;
    const can = CAN_UPGRADES[state.canLevel];
    text('TOOLS', tx, BOTTOM_Y + 28, 16, PALETTE.muted, 'left', 'bold');
    text(`Watering can: ${can.name} (Lv${state.canLevel + 1})`, tx, BOTTOM_Y + 54, 16, PALETTE.text, 'left');
    const next = CAN_UPGRADES[state.canLevel + 1];
    text(next ? `B: upgrade to ${next.name} — $${next.cost}` : 'Can fully upgraded!', tx, BOTTOM_Y + 78, 15, PALETTE.muted, 'left');
    text(`F: fertiliser $${FERTILIZER.cost} (2x growth)`, tx, BOTTOM_Y + 100, 15, PALETTE.muted, 'left');
    text('Click a bed to act · Space water · E harvest', tx, BOTTOM_Y + 124, 13, PALETTE.muted, 'left');
  }

  function drawBanner(state) {
    if (state.bannerTimer <= 0 || !state.banner) return;
    const alpha = Math.min(1, state.bannerTimer);
    context.globalAlpha = alpha;
    text(state.banner, FIELD.width / 2, 150, 30, '#fff3c4', 'center', 'bold');
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 30, 16, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.darkText, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 34, 21, '#5d4a33', 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, '#2e7d32', 'center', 'bold');
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0d2b16';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawBeds(state);
    drawPests(state, time);
    drawGardener(state, time);
    if (state.weather === 2) drawRain(time);
    drawHud(state);
    drawCalendar(state);
    drawBottom(state);
    if (screen !== SCREEN_OVER) drawBanner(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('SUNPATCH GARDEN', [
        "Mira's four-season garden — plant, water, harvest,",
        'and drive off the Grub King before he eats the crop.',
        `Best score ${best}`,
      ], 'Demo playing — press any key or click to take over');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      drawPanel('HARVEST YEAR COMPLETE!', [
        `FINAL SCORE  ${state.score}`,
        `Coins earned ${state.score}   ·   Crops harvested ${state.harvests}`,
        `Grub Kings beaten ${state.bossBeaten}   ·   Best ${Math.max(best, state.score)}`,
      ], 'Press R to plant a new year');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
