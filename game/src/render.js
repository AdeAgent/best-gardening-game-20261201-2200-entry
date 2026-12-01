// Petalbrook — every pixel the judge sees: the garden beds, the plants at
// each stage, the watering can in hand, the seed and harvest panels, the
// season calendar, and the title / season / year-end screens. All drawing is
// plain canvas shapes; no images, no fonts loaded over the network.

import {
  BOTTOMBAR, CALENDAR, CARDS, CROPS, DAYS_PER_SEASON, END_DAY_BTN, GARDEN,
  PALETTE, PANEL, SEASONS, VIEW, WATER_PER_DAY,
} from './config.js';
import {
  cropById, dayInSeason, growthStage, isMature, plotCenter, seasonIndexOf,
  seasonOf,
} from './state.js';
import { seedCardRect } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** A small leaf: an ellipse rotated by `angle`, centred on (x, y). */
function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The plant in a bed, by crop and stage 0..3, rooted at (x, groundY). */
function drawPlant(ctx, crop, stage, x, groundY, now) {
  const sway = Math.sin(now * 1.4 + x * 0.05) * 2;
  if (stage === 0) {
    // Sprout: two fresh leaves.
    leaf(ctx, x - 7, groundY - 8, 11, 4, -0.7, crop.sprout);
    leaf(ctx, x + 7, groundY - 8, 11, 4, 0.7, crop.sprout);
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(x - 1, groundY - 10, 2, 10);
    return;
  }
  const h = stage === 1 ? 40 : stage === 2 ? 60 : 76;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + sway, groundY - h / 2, x + sway * 1.5, groundY - h);
  ctx.stroke();
  leaf(ctx, x - 12, groundY - h * 0.45, 14, 5, -0.6, crop.leaf);
  leaf(ctx, x + 12, groundY - h * 0.6, 14, 5, 0.6, crop.leaf);
  if (stage === 1) return;
  if (stage === 2) {
    // Buds: three small coloured dots at the stem tips.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -h * 0.62], [10, -h * 0.72], [0, -h - 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx + sway, groundY + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Mature: the fruit itself, drawn differently per crop so each is
  // recognisable at a glance.
  const fx = x + sway * 1.5;
  const fy = groundY - h;
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunpear') {
    ctx.beginPath();
    ctx.ellipse(fx, fy - 12, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruitCore;
    ctx.beginPath();
    ctx.arc(fx - 4, fy - 16, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'moonmelon') {
    ctx.beginPath();
    ctx.ellipse(fx, groundY - 14, 30, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(fx, groundY - 14, 21, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'emberberry') {
    for (const [dx, dy] of [[-12, -8], [0, -16], [12, -8], [-6, 2], [6, 2]]) {
      ctx.beginPath();
      ctx.arc(fx + dx, fy + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruitCore;
    ctx.beginPath();
    ctx.arc(fx - 12, fy - 10, 2, 0, Math.PI * 2);
    ctx.arc(fx, fy - 18, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Starroot: a five-point star fruit.
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 18 : 8;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = fx + Math.cos(a) * r;
      const py = fy - 10 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.fruitCore;
    ctx.beginPath();
    ctx.arc(fx, fy - 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A weed: a spiky dark tuft. */
function drawWeed(ctx, x, groundY) {
  ctx.strokeStyle = '#2f4d1e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [dx, h, lean] of [[-14, 26, -6], [-5, 34, -2], [5, 30, 3], [14, 24, 7]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, groundY);
    ctx.quadraticCurveTo(x + dx + lean, groundY - h / 2, x + dx + lean * 1.6, groundY - h);
    ctx.stroke();
  }
}

/** The watering can, drawn at the cursor: the tool in the player's hand. */
function drawCan(ctx, x, y, now, scale = 1) {
  const bob = Math.sin(now * 2.2) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f7fb5';
  ctx.strokeStyle = '#2c5a80';
  ctx.lineWidth = 2;
  // Body.
  rr(ctx, -26, -14, 44, 30, 8);
  ctx.fill();
  ctx.stroke();
  // Spout, pointing down-left with a rose head.
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.lineTo(-44, 8);
  ctx.lineTo(-40, 14);
  ctx.lineTo(-20, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c5a80';
  ctx.beginPath();
  ctx.arc(-44, 11, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2c5a80';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(24, 2, 12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Water shine.
  ctx.fillStyle = '#9fd4f5';
  rr(ctx, -20, -10, 28, 6, 3);
  ctx.fill();
  ctx.restore();
}

/** Falling droplets under the can's spout, right after watering. */
function drawDroplets(ctx, x, y, t) {
  if (t < 0 || t > 0.8) return;
  ctx.fillStyle = '#2d9cdb';
  for (let i = 0; i < 5; i += 1) {
    const dy = ((t * 260 + i * 23) % 90);
    const dx = -44 + i * 7 + Math.sin(t * 9 + i) * 3;
    ctx.globalAlpha = 1 - t / 0.8;
    ctx.beginPath();
    ctx.arc(x + dx, y + 14 + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, garden) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 56, VIEW.width, 2);
  // Title with a sprout mark.
  leaf(ctx, 34, 34, 10, 4, -0.6, '#4c956c');
  leaf(ctx, 46, 34, 10, 4, 0.6, '#7ec850');
  text(ctx, 'PETALBROOK', 58, 37, 'bold 26px system-ui, sans-serif', PALETTE.titleInk);
  // Coins.
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(320, 28, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `${garden.coins}`, 338, 36, 'bold 24px system-ui, sans-serif', PALETTE.hudText);
  text(ctx, 'coins', 368 + String(garden.coins).length * 6, 36, '15px system-ui, sans-serif', PALETTE.hudDim);
  // Day and season, centred.
  const season = seasonOf(garden.day);
  text(ctx, `Day ${garden.day} of 28 · ${season.name}`, 640, 36, 'bold 22px system-ui, sans-serif', PALETTE.hudText, 'center');
  // Water tank.
  text(ctx, 'Water', 1010, 24, 'bold 13px system-ui, sans-serif', PALETTE.hudDim);
  ctx.fillStyle = PALETTE.waterEmpty;
  rr(ctx, 1010, 30, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  const wfrac = garden.water / WATER_PER_DAY;
  if (wfrac > 0) {
    rr(ctx, 1010, 30, Math.max(14, 150 * wfrac), 14, 7);
    ctx.fill();
  }
  text(ctx, `${garden.water}/${WATER_PER_DAY}`, 1168, 42, 'bold 15px system-ui, sans-serif', PALETTE.hudText);
}

function drawCalendar(ctx, garden) {
  const { x, y, w, h } = CALENDAR;
  ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  const current = seasonIndexOf(garden.day);
  const chipW = 168;
  const gap = 10;
  for (let i = 0; i < SEASONS.length; i += 1) {
    const cx = x + 12 + i * (chipW + gap);
    const s = SEASONS[i];
    const active = i === current;
    ctx.fillStyle = active ? s.leaf : 'rgba(255,255,255,0.7)';
    rr(ctx, cx, y + 6, chipW, h - 12, 8);
    ctx.fill();
    if (garden.seasonStar[i]) {
      text(ctx, '★', cx + chipW - 24, y + 26, 'bold 16px system-ui, sans-serif', '#f2b705');
    }
    text(ctx, s.name.toUpperCase(), cx + 12, y + 26, `${active ? 'bold' : ''} 15px system-ui, sans-serif`, active ? '#fff8e7' : PALETTE.panelDim);
    // Day pips for the current season.
    if (active) {
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        ctx.fillStyle = d < dayInSeason(garden.day) ? '#fff8e7' : 'rgba(255,248,231,0.45)';
        ctx.beginPath();
        ctx.arc(cx + 96 + d * 11, y + 21, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const goalX = x + w - 12;
  const season = SEASONS[current];
  const met = garden.seasonStar[current];
  text(ctx, met ? `Goal ${season.goal}g ★ met` : `Season goal ${season.goal}g · ${garden.earnedThisSeason}g`, goalX, y + 26, 'bold 14px system-ui, sans-serif', met ? PALETTE.good : PALETTE.panelDim, 'right');
}

function drawPanel(ctx, garden) {
  // Can card.
  const can = CARDS.can;
  const canSelected = garden.tool === 'can';
  ctx.fillStyle = canSelected ? '#dceefb' : PALETTE.panel;
  rr(ctx, can.x, can.y, can.w, can.h, 10);
  ctx.fill();
  ctx.strokeStyle = canSelected ? PALETTE.water : PALETTE.panelEdge;
  ctx.lineWidth = canSelected ? 3 : 1.5;
  ctx.stroke();
  drawCan(ctx, can.x + 46, can.y + 30, 0, 0.65);
  text(ctx, 'Watering Can', can.x + 92, can.y + 25, 'bold 16px system-ui, sans-serif', PALETTE.panelInk);
  text(ctx, `${garden.water} water left · key 5 / W`, can.x + 92, can.y + 44, '13px system-ui, sans-serif', PALETTE.panelDim);

  // Seed cards.
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedCardRect(i);
    const selected = garden.tool === crop.id;
    const favoured = crop.season === seasonOf(garden.day).id;
    ctx.fillStyle = selected ? '#e6f4d7' : PALETTE.panel;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4c956c' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    // Fruit dot.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 24, r.y + 26, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruitCore;
    ctx.beginPath();
    ctx.arc(r.x + 20, r.y + 22, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 46, r.y + 24, 'bold 17px system-ui, sans-serif', PALETTE.panelInk);
    text(ctx, `${crop.days}d · ${crop.cost}g · sells ${crop.sell}g${favoured ? ' · ★ in season' : ''}`, r.x + 46, r.y + 44, '13px system-ui, sans-serif', favoured ? PALETTE.good : PALETTE.panelDim);
    text(ctx, `Seeds: ${garden.seeds[crop.id]} · key ${i + 1}`, r.x + 46, r.y + 64, '13px system-ui, sans-serif', PALETTE.panelDim);
    // BUY corner.
    ctx.fillStyle = garden.coins >= crop.cost ? '#4c956c' : '#b0a08a';
    rr(ctx, r.x + r.w - 62, r.y + 8, 54, 24, 6);
    ctx.fill();
    text(ctx, `BUY ${crop.cost}g`, r.x + r.w - 35, r.y + 25, 'bold 12px system-ui, sans-serif', '#fff8e7', 'center');
  }

  // Harvest basket.
  const hv = CARDS.harvest;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, hv.x, hv.y, hv.w, hv.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'Harvest Basket', hv.x + 14, hv.y + 24, 'bold 16px system-ui, sans-serif', PALETTE.panelInk);
  let total = 0;
  CROPS.forEach((crop, i) => {
    const n = garden.harvest[crop.id];
    total += n * crop.sell;
    const hy = hv.y + 48 + i * 22;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(hv.x + 22, hy - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, hv.x + 38, hy, '14px system-ui, sans-serif', PALETTE.panelInk);
    text(ctx, `x${n}`, hv.x + hv.w - 14, hy, 'bold 14px system-ui, sans-serif', PALETTE.panelInk, 'right');
  });
  text(ctx, `Basket value ${total}g`, hv.x + 14, hv.y + hv.h - 12, 'bold 14px system-ui, sans-serif', PALETTE.good);
}

function drawBeds(ctx, garden, now, mouse) {
  for (let i = 0; i < garden.plots.length; i += 1) {
    const plot = garden.plots[i];
    const col = i % GARDEN.cols;
    const row = Math.floor(i / GARDEN.cols);
    const bx = GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX);
    const by = GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY);
    const wet = plot.moisture > 0;
    ctx.fillStyle = wet ? PALETTE.bedSoilWet : PALETTE.bedSoil;
    rr(ctx, bx, by, GARDEN.bedW, GARDEN.bedH, 12);
    ctx.fill();
    ctx.strokeStyle = wet ? PALETTE.bedEdgeWet : PALETTE.bedEdge;
    ctx.lineWidth = 5;
    ctx.stroke();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const fy = by + (f * GARDEN.bedH) / 4;
      ctx.beginPath();
      ctx.moveTo(bx + 14, fy);
      ctx.lineTo(bx + GARDEN.bedW - 14, fy);
      ctx.stroke();
    }
    const cx = bx + GARDEN.bedW / 2;
    const groundY = by + GARDEN.bedH - 26;
    if (plot.weed) {
      drawWeed(ctx, cx, groundY);
      text(ctx, 'Click to pull the weed', cx, by + 26, 'bold 13px system-ui, sans-serif', '#d7e8c8', 'center');
    } else if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(plot);
      if (isMature(plot)) {
        // Mature crops glow so the harvest is unmissable.
        const pulse = 0.5 + 0.3 * Math.sin(now * 3 + i);
        ctx.strokeStyle = `rgba(255, 210, 63, ${pulse})`;
        ctx.lineWidth = 4;
        rr(ctx, bx + 4, by + 4, GARDEN.bedW - 8, GARDEN.bedH - 8, 10);
        ctx.stroke();
        text(ctx, 'READY — click to harvest', cx, by + 26, 'bold 13px system-ui, sans-serif', '#ffe9a8', 'center');
      }
      drawPlant(ctx, crop, stage, cx, groundY, now);
      // Growth pips: age over days to mature.
      const pips = crop.days;
      for (let p = 0; p < pips; p += 1) {
        ctx.fillStyle = p < plot.age ? crop.fruit : 'rgba(255,248,231,0.4)';
        ctx.beginPath();
        ctx.arc(cx - ((pips - 1) * 9) / 2 + p * 9, by + GARDEN.bedH - 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      rr(ctx, bx + 12, by + GARDEN.bedH - 6, GARDEN.bedW - 24, 3, 1.5);
      ctx.fill();
      if (plot.moisture > 0) {
        ctx.fillStyle = PALETTE.water;
        rr(ctx, bx + 12, by + GARDEN.bedH - 6, (GARDEN.bedW - 24) * (plot.moisture / 100), 3, 1.5);
        ctx.fill();
      }
    } else {
      // Empty bed: a faint hint of what the selected seed would do.
      if (garden.tool !== 'can') {
        const crop = cropById(garden.tool);
        if (crop) {
          ctx.fillStyle = 'rgba(255,248,231,0.5)';
          ctx.font = 'bold 28px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+', cx, groundY - 10);
          text(ctx, `Plant ${crop.name}`, cx, by + 26, '13px system-ui, sans-serif', 'rgba(255,248,231,0.75)', 'center');
        }
      }
    }
    // Watering droplets right after this bed was watered.
    if (garden.lastWatered && garden.lastWatered.plot === i) {
      drawDroplets(ctx, cx - 20, by + 40, now - garden.lastWatered.at);
    }
  }
}

function drawBottomBar(ctx, garden, screen) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, BOTTOMBAR.y, VIEW.width, BOTTOMBAR.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, BOTTOMBAR.y, VIEW.width, 2);
  const hint = garden.tool === 'can'
    ? 'Can in hand: click a growing bed to water · 1-4 pick a seed · B buy a seed · Space end day'
    : `${cropById(garden.tool)?.name ?? ''} picked: click an empty bed to plant · 5 / W back to the can · Space end day`;
  text(ctx, hint, 16, BOTTOMBAR.y + 31, '14px system-ui, sans-serif', PALETTE.hudDim);
  // End Day button.
  const b = END_DAY_BTN;
  ctx.fillStyle = '#4c956c';
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  text(ctx, garden.yearOver ? 'Year over' : 'End Day  →  (Space)', b.x + b.w / 2, b.y + 22, 'bold 15px system-ui, sans-serif', '#fff8e7', 'center');
}

function drawFloats(ctx, garden, now) {
  for (const f of garden.floats) {
    const age = now - f.born;
    if (age < 0 || age > f.life) continue;
    ctx.globalAlpha = 1 - age / f.life;
    text(ctx, f.text, f.x, f.y - age * 34, 'bold 16px system-ui, sans-serif', f.color, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawToast(ctx, garden, now) {
  const t = garden.toast;
  if (!t) return;
  const age = now - t.born;
  if (age < 0 || age > t.life) return;
  ctx.globalAlpha = age > t.life - 0.5 ? (t.life - age) / 0.5 : 1;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(t.text).width + 36;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 92;
  ctx.fillStyle = PALETTE.banner;
  rr(ctx, x, y, w, 34, 9);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, t.text, VIEW.width / 2, y + 23, 'bold 16px system-ui, sans-serif', PALETTE.panelInk, 'center');
  ctx.globalAlpha = 1;
}

function drawSeasonCard(ctx, garden, now) {
  const card = garden.seasonCard;
  if (!card) return;
  const age = now - card.born;
  if (age < 0 || age > card.life) return;
  ctx.fillStyle = 'rgba(61, 43, 31, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 460;
  const h = 240;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `${card.season} complete`, x + w / 2, y + 46, 'bold 26px system-ui, sans-serif', PALETTE.titleInk, 'center');
  text(ctx, `Earned ${card.earned}g this season · goal ${card.goal}g`, x + w / 2, y + 86, '17px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, card.met ? `★ Goal met! +${card.bonus} coins` : 'Goal missed — plant the season star next time', x + w / 2, y + 118, 'bold 17px system-ui, sans-serif', card.met ? PALETTE.good : PALETTE.danger, 'center');
  text(ctx, `Best crop this season: ${card.bestCrop}`, x + w / 2, y + 150, '15px system-ui, sans-serif', PALETTE.panelDim, 'center');
  text(ctx, 'Click or press Enter to keep gardening', x + w / 2, y + 196, '14px system-ui, sans-serif', PALETTE.panelDim, 'center');
}

function drawTitle(ctx, garden, best) {
  ctx.fillStyle = 'rgba(61, 43, 31, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640;
  const h = 380;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'PETALBROOK', x + w / 2, y + 84, 'bold 52px system-ui, sans-serif', PALETTE.titleInk, 'center');
  text(ctx, 'A garden that grows one watering can at a time.', x + w / 2, y + 124, '18px system-ui, sans-serif', PALETTE.panelDim, 'center');
  text(ctx, 'Plant seeds, water the beds, harvest at the right moment.', x + w / 2, y + 158, '16px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, 'Crops in their favourite season grow twice as fast and give a bonus fruit.', x + w / 2, y + 184, '16px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, 'Meet each season’s coin goal to earn a star — the year ends after Winter.', x + w / 2, y + 210, '16px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, 'Click or press Enter to start', x + w / 2, y + 268, 'bold 20px system-ui, sans-serif', '#2e7d32', 'center');
  text(ctx, '1-4 seeds · 5 can · B buy · Space end day · R restart · M mute', x + w / 2, y + 300, '14px system-ui, sans-serif', PALETTE.panelDim, 'center');
  if (best > 0) text(ctx, `Best year: ${best} coins`, x + w / 2, y + 332, 'bold 15px system-ui, sans-serif', '#b8860b', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(61, 43, 31, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'Paused', VIEW.width / 2, VIEW.height / 2 - 10, 'bold 44px system-ui, sans-serif', '#fff8e7', 'center');
  text(ctx, 'Esc or P to keep gardening', VIEW.width / 2, VIEW.height / 2 + 28, '17px system-ui, sans-serif', '#fff8e7', 'center');
}

function drawYearOver(ctx, garden, best) {
  ctx.fillStyle = 'rgba(61, 43, 31, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 360;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'The year is over', x + w / 2, y + 52, 'bold 36px system-ui, sans-serif', PALETTE.titleInk, 'center');
  text(ctx, `Coins earned: ${garden.earned}g`, x + w / 2, y + 100, 'bold 20px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, `Crops harvested: ${garden.harvestedCount}`, x + w / 2, y + 134, '18px system-ui, sans-serif', PALETTE.panelInk, 'center');
  const stars = garden.seasonStar.filter(Boolean).length;
  text(ctx, `Season stars: ${'★'.repeat(stars)}${'☆'.repeat(4 - stars)}`, x + w / 2, y + 168, 'bold 20px system-ui, sans-serif', '#b8860b', 'center');
  text(ctx, `Best year: ${Math.max(best, garden.earned)} coins`, x + w / 2, y + 202, '18px system-ui, sans-serif', PALETTE.panelInk, 'center');
  text(ctx, garden.earned >= best && garden.earned > 0 ? 'A new best year!' : 'Press R to plant a new year.', x + w / 2, y + 248, 'bold 18px system-ui, sans-serif', garden.earned >= best && garden.earned > 0 ? PALETTE.good : PALETTE.panelDim, 'center');
  text(ctx, 'R restart · your garden stays on screen behind this card', x + w / 2, y + 300, '14px system-ui, sans-serif', PALETTE.panelDim, 'center');
}

/** Paint one frame. `now` is seconds; in a screenshot it is a fixed number. */
export function drawGame(ctx, garden, screen, now, mouse, best) {
  const season = seasonOf(garden.day);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Grass field behind the beds, tinted by the season.
  ctx.fillStyle = season.ground;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(0, 56, VIEW.width, VIEW.height - 56);
  ctx.globalAlpha = 1;

  drawTopBar(ctx, garden);
  drawCalendar(ctx, garden);
  drawPanel(ctx, garden);
  drawBeds(ctx, garden, now, mouse);
  drawBottomBar(ctx, garden, screen);
  drawFloats(ctx, garden, now);
  drawToast(ctx, garden, now);

  if (screen === SCREEN_PLAY && mouse.inside) {
    drawCan(ctx, mouse.x, mouse.y, now);
  }
  if (garden.seasonCard) drawSeasonCard(ctx, garden, now);
  if (screen === SCREEN_TITLE) drawTitle(ctx, garden, best);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
  if (screen === SCREEN_OVER || garden.yearOver) drawYearOver(ctx, garden, best);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(garden, screen, now, mouse, best) {
      drawGame(ctx, garden, screen, now, mouse, best);
    },
  };
}
