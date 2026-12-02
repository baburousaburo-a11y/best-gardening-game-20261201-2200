// All the drawing: the sky and ground by season, the beds with their crops at each stage of
// growth, the gardener with the tool in hand, the water drops, and the HUD — the season
// calendar and weather up top, the seed pouch and harvest basket on the right, the tool belt
// along the bottom. The canvas is a fixed 1280x720 logical area scaled to the window.
import {
  BELT, CROP_ORDER, CROPS, DAYS_PER_SEASON, FIELD, FONT, GRID, PALETTE, PANEL, SEASONS,
  STAGES, TOOL_NAMES, TOOLS,
} from './config.js';
import { plotRect, stageOf } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pseudo(index, salt) {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function createRenderer(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // ---- plants ----
  function drawSeed(ctx, x, y) {
    ctx.fillStyle = '#e8dcc0';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x - 8 + i * 8, y + (i % 2) * 4 - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLeaf(ctx, x, y, len, angle, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlant(ctx, plot, type, stage, px, py, scale) {
    const c = CROPS[type].colours;
    const s = scale;
    if (stage === 0) {
      drawSeed(ctx, px, py);
      return;
    }
    if (stage === 1) {
      drawLeaf(ctx, px, py, 14 * s, -0.7, c.sprout);
      drawLeaf(ctx, px, py, 14 * s, -2.4, c.sprout);
      return;
    }
    // Stem and leaves for growing, mature and ready plants.
    const height = stage === 2 ? 26 * s : stage === 3 ? 36 * s : 34 * s;
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 3 * s, py - height * 0.6, px, py - height);
    ctx.stroke();
    drawLeaf(ctx, px, py - height * 0.45, 18 * s, -0.9, c.leaf);
    drawLeaf(ctx, px, py - height * 0.55, 18 * s, -2.2, c.leaf);
    if (stage === 2) return;
    drawLeaf(ctx, px, py - height * 0.8, 16 * s, -0.5, c.leaf);
    drawLeaf(ctx, px, py - height * 0.85, 16 * s, -2.6, c.leaf);
    const topY = py - height;
    if (stage === 3) {
      // A bud about to open.
      ctx.fillStyle = c.flower;
      ctx.beginPath();
      ctx.arc(px, topY - 3 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Ready: the crop itself, drawn per kind.
    if (type === 'tomato') {
      for (const [ox, oy, r] of [[-7, -4, 7], [7, -6, 6], [0, 2, 7]]) {
        ctx.fillStyle = c.fruit;
        ctx.beginPath();
        ctx.arc(px + ox * s, topY + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(px + (ox - 2) * s, topY + (oy - 2) * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'carrot') {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.moveTo(px - 6 * s, py - 2 * s);
      ctx.lineTo(px + 6 * s, py - 2 * s);
      ctx.lineTo(px, py + 12 * s);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'pumpkin') {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.ellipse(px, topY + 4 * s, 13 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a10';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.ellipse(px, topY + 4 * s, 7 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === 'sunflower') {
      ctx.strokeStyle = '#5d8a2f';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 52 * s);
      ctx.stroke();
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.arc(px, py - 56 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.flower;
      ctx.beginPath();
      ctx.arc(px, py - 56 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Berry: a little bush with pink clusters.
      for (const [ox, oy] of [[-8, -6], [6, -8], [0, -2], [-3, -12], [8, 0]]) {
        ctx.fillStyle = c.fruit;
        ctx.beginPath();
        ctx.arc(px + ox * s, topY + oy * s, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawWeed(ctx, x, y) {
    ctx.strokeStyle = '#3d6b22';
    ctx.lineWidth = 2.5;
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.sin(a) * 8, y - 10, x + Math.sin(a) * 14, y - 18);
      ctx.stroke();
    }
  }

  // ---- the gardener ----
  function drawGardener(ctx, state) {
    const g = state.gardener;
    const tool = TOOLS[state.tool];
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y + 16, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and apron body.
    ctx.fillStyle = '#4a6b8a';
    ctx.fillRect(g.x - 11, g.y + 2, 9, 14);
    ctx.fillRect(g.x + 2, g.y + 2, 9, 14);
    ctx.fillStyle = '#5d8a4a';
    roundRect(ctx, g.x - 14, g.y - 14, 28, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#7fae5a';
    ctx.fillRect(g.x - 14, g.y - 2, 28, 5);
    // Arms: the right one holds the tool.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.x - 12, g.y - 8);
    ctx.lineTo(g.x - 20, g.y + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(g.x + 12, g.y - 8);
    ctx.lineTo(g.x + 22, g.y + 4);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = '#f0c49a';
    ctx.beginPath();
    ctx.arc(g.x, g.y - 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - 28, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - 31, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5a2e';
    ctx.fillRect(g.x - 10, g.y - 32, 20, 2.5);
    // The tool in hand.
    const hx = g.x + 24;
    const hy = g.y + 2;
    if (tool === 'hoe') {
      ctx.strokeStyle = '#8a6b46';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy + 10);
      ctx.lineTo(hx + 8, hy - 14);
      ctx.stroke();
      ctx.fillStyle = '#b8bcc4';
      ctx.beginPath();
      ctx.moveTo(hx + 8, hy - 14);
      ctx.lineTo(hx + 16, hy - 6);
      ctx.lineTo(hx + 10, hy - 2);
      ctx.closePath();
      ctx.fill();
    } else if (tool === 'seed') {
      ctx.fillStyle = '#d8c49a';
      ctx.save();
      ctx.translate(hx, hy - 4);
      ctx.rotate(0.4);
      ctx.fillRect(-7, -9, 14, 18);
      ctx.fillStyle = '#5d8a4a';
      ctx.font = 'bold 9px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('SEED', 0, 1);
      ctx.restore();
      ctx.strokeStyle = '#3f8f2f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 13);
      ctx.lineTo(hx, hy - 19);
      ctx.stroke();
      drawLeaf(ctx, hx, hy - 19, 8, -0.8, '#6fbf4a');
    } else if (tool === 'water') {
      // The watering can, tilted as if mid-pour.
      ctx.fillStyle = '#7fa8c9';
      roundRect(ctx, hx - 10, hy - 12, 20, 16, 5);
      ctx.fill();
      ctx.strokeStyle = '#5d84a5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy - 8);
      ctx.lineTo(hx + 22, hy - 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 10);
      ctx.quadraticCurveTo(hx - 16, hy - 18, hx - 8, hy - 20);
      ctx.stroke();
      ctx.fillStyle = '#5d84a5';
      ctx.beginPath();
      ctx.arc(hx + 23, hy - 17, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Harvest basket.
      ctx.fillStyle = '#a87c4a';
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - 6);
      ctx.lineTo(hx + 12, hy - 6);
      ctx.lineTo(hx + 8, hy + 8);
      ctx.lineTo(hx - 8, hy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a6b46';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, hy - 6, 10, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#e8483f';
      ctx.beginPath();
      ctx.arc(hx - 4, hy - 8, 4, 0, Math.PI * 2);
      ctx.arc(hx + 4, hy - 9, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- HUD pieces ----
  function drawWeatherIcon(ctx, x, y, weather) {
    if (weather === 'sunny') {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
        ctx.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.arc(x - 6, y + 2, 7, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 3, 9, 0, Math.PI * 2);
      ctx.arc(x + 11, y + 2, 6, 0, Math.PI * 2);
      ctx.fill();
      if (weather === 'rain') {
        ctx.strokeStyle = '#4fc3f7';
        ctx.lineWidth = 2;
        for (const ox of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.moveTo(x + ox, y + 10);
          ctx.lineTo(x + ox - 2, y + 17);
          ctx.stroke();
        }
      }
    }
  }

  function drawCalendar(ctx, state) {
    const x0 = 330;
    const y0 = 14;
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let s = 0; s < SEASONS.length; s += 1) {
      const x = x0 + s * 132;
      const active = s === state.season;
      ctx.fillStyle = active ? 'rgba(242,201,76,0.25)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, y0, 124, 40, 8);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        roundRect(ctx, x, y0, 124, 40, 8);
        ctx.stroke();
      }
      ctx.fillStyle = active ? PALETTE.gold : PALETTE.muted;
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(SEASONS[s].name, x + 8, y0 + 11);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const filled = s < state.season || (s === state.season && d < state.day - 1);
        const today = s === state.season && d === state.day - 1;
        ctx.fillStyle = today ? PALETTE.gold : filled ? '#8ec9ee' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + 12 + d * 11, y0 + 30, today ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawTopBar(ctx, state) {
    ctx.fillStyle = 'rgba(16, 22, 16, 0.78)';
    roundRect(ctx, 12, 8, FIELD.width - 24, 56, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUNGROVE', 26, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText('a pocket garden', 26, 50);
    drawCalendar(ctx, state);
    // Weather and purse on the right.
    drawWeatherIcon(ctx, 920, 30, state.weather);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(state.weather === 'sunny' ? 'Sunny' : state.weather === 'cloudy' ? 'Cloudy' : 'Rain', 940, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    const dayLabel = `Day ${state.day} / ${DAYS_PER_SEASON}`;
    ctx.fillText(dayLabel, 940, 48);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(1072, 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5a10';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('$', 1072, 31);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(String(state.coins), 1088, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText(`earned ${state.earned}`, 1088, 48);
  }

  function drawPanel(ctx, state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    ctx.stroke();
    let y = PANEL.y + 24;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Seed pouch', PANEL.x + 16, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText('click a seed, then plant it', PANEL.x + 110, y);
    y += 26;
    for (const type of CROP_ORDER) {
      const crop = CROPS[type];
      const selected = state.seedType === type;
      const rowY = y;
      if (selected) {
        ctx.fillStyle = 'rgba(242,201,76,0.18)';
        roundRect(ctx, PANEL.x + 8, rowY - 13, PANEL.w - 16, 26, 7);
        ctx.fill();
      }
      ctx.fillStyle = crop.colours.fruit;
      ctx.beginPath();
      ctx.arc(PANEL.x + 24, rowY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '13px ' + FONT;
      ctx.fillText(crop.label, PANEL.x + 38, rowY);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      const mult = crop.seasonMult[state.season];
      ctx.fillText(mult >= 1 ? 'in season' : mult >= 0.6 ? 'slow now' : 'out of season', PANEL.x + 118, rowY);
      ctx.fillStyle = state.seeds[type] > 0 ? PALETTE.text : PALETTE.danger;
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(`x${state.seeds[type]}`, PANEL.x + PANEL.w - 62, rowY);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '11px ' + FONT;
      ctx.fillText(`+$${crop.seedPrice}`, PANEL.x + PANEL.w - 14, rowY);
      ctx.textAlign = 'left';
      y += 28;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText('Click +$ to buy one seed  ·  Q / E change seed', PANEL.x + 16, y + 2);
    y += 30;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 12, y);
    ctx.lineTo(PANEL.x + PANEL.w - 12, y);
    ctx.stroke();
    y += 24;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('Harvest basket', PANEL.x + 16, y);
    y += 26;
    let any = false;
    for (const type of CROP_ORDER) {
      const n = state.harvest[type];
      if (n === 0) continue;
      any = true;
      ctx.fillStyle = CROPS[type].colours.fruit;
      ctx.beginPath();
      ctx.arc(PANEL.x + 24, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '13px ' + FONT;
      ctx.fillText(CROPS[type].label, PANEL.x + 38, y);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.fillText(`$${CROPS[type].value} each`, PANEL.x + 118, y);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(`x${n}`, PANEL.x + PANEL.w - 14, y);
      ctx.textAlign = 'left';
      y += 26;
    }
    if (!any) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '12px ' + FONT;
      ctx.fillText('Nothing picked yet — harvest a ready crop.', PANEL.x + 16, y);
      y += 26;
    }
    y += 8;
    const total = CROP_ORDER.reduce((sum, t) => sum + state.harvest[t] * CROPS[t].value, 0);
    ctx.fillStyle = total > 0 ? PALETTE.gold : 'rgba(255,255,255,0.18)';
    roundRect(ctx, PANEL.x + 12, y, PANEL.w - 24, 36, 8);
    ctx.fill();
    ctx.fillStyle = total > 0 ? '#3a2c05' : PALETTE.muted;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(total > 0 ? `Sell basket — $${total}  (S)` : 'Sell basket  (S)', PANEL.x + PANEL.w / 2, y + 18);
    ctx.textAlign = 'left';
    y += 52;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText(`Planted ${state.planted}  ·  Watered ${state.watered}  ·  Picked ${state.harvested}`, PANEL.x + 16, y);
  }

  function drawBelt(ctx, state) {
    const bw = 150;
    const gap = 12;
    const totalW = TOOLS.length * bw + (TOOLS.length - 1) * gap;
    const x0 = (FIELD.width - totalW) / 2 - 60;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < TOOLS.length; i += 1) {
      const x = x0 + i * (bw + gap);
      const selected = state.tool === i;
      ctx.fillStyle = selected ? 'rgba(242,201,76,0.92)' : 'rgba(16, 22, 16, 0.78)';
      roundRect(ctx, x, BELT.y, bw, 52, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 2;
        roundRect(ctx, x, BELT.y, bw, 52, 10);
        ctx.stroke();
      }
      ctx.fillStyle = selected ? '#3a2c05' : PALETTE.text;
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText(`${i + 1} · ${TOOL_NAMES[TOOLS[i]]}`, x + bw / 2, BELT.y + 19);
      ctx.fillStyle = selected ? '#6b5510' : PALETTE.muted;
      ctx.font = '11px ' + FONT;
      const hints = ['till soil, pull weeds', 'sow the chosen seed', 'soak a dry bed', 'pick a ready crop'];
      ctx.fillText(hints[i], x + bw / 2, BELT.y + 38);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(16, 22, 16, 0.78)';
    roundRect(ctx, FIELD.width - 218, BELT.y, 206, 52, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.fillText('Move: WASD / arrows / click', FIELD.width - 206, BELT.y + 18);
    ctx.fillText('Space: use tool  ·  M: sound', FIELD.width - 206, BELT.y + 36);
  }

  function drawSkyAndGround(ctx, state) {
    const season = SEASONS[state.season];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(0.55, season.skyBottom);
    grad.addColorStop(0.551, season.ground);
    grad.addColorStop(1, season.ground);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A few drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = 140 + i * 420 + pseudo(i, state.day) * 60;
      const cy = 84 + pseudo(i, 7) * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 38, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(120,180,230,0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = pseudo(i, 3) * FIELD.width;
        const ry = (pseudo(i, 11) * 300 + state.dayT * 260) % 320 + 70;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }
    // A low fence along the back of the garden.
    ctx.fillStyle = '#8a6b46';
    for (let x = 30; x < 940; x += 46) ctx.fillRect(x, 84, 6, 18);
    ctx.fillRect(28, 88, 912, 4);
  }

  function drawBeds(ctx, state, hover) {
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const plot = state.plots[row * GRID.cols + col];
        const r = plotRect(col, row);
        const wet = plot.tilled && plot.moisture > 0.4;
        ctx.fillStyle = plot.tilled ? (wet ? PALETTE.soilWet : PALETTE.soilTilled) : PALETTE.soilUntilled;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        ctx.strokeStyle = plot.tilled ? PALETTE.soilTilledEdge : PALETTE.soilUntilledEdge;
        ctx.lineWidth = 2;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
        if (plot.tilled) {
          // Furrows, and a damp sheen when freshly watered.
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 2;
          for (let f = 1; f <= 3; f += 1) {
            const fy = r.y + (f * r.h) / 4;
            ctx.beginPath();
            ctx.moveTo(r.x + 8, fy);
            ctx.lineTo(r.x + r.w - 8, fy);
            ctx.stroke();
          }
          if (plot.moisture < 0.15) {
            ctx.fillStyle = 'rgba(240,200,120,0.9)';
            ctx.font = 'bold 10px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText('DRY', r.x + r.w / 2, r.y + 13);
            ctx.textAlign = 'left';
          }
        }
        // The plants, two or three per bed for a lush look.
        if (plot.crop) {
          const stage = stageOf(plot);
          const count = plot.crop.type === 'pumpkin' ? 2 : 3;
          for (let p = 0; p < count; p += 1) {
            const px = r.x + r.w * (0.25 + 0.25 * p) + (pseudo(row * GRID.cols + col, p) - 0.5) * 14;
            const py = r.y + r.h * 0.62 + (pseudo(p, row * GRID.cols + col) - 0.5) * 18;
            drawPlant(ctx, plot, plot.crop.type, stage, px, py, 1);
          }
          if (stage === 4) {
            ctx.fillStyle = 'rgba(242,201,76,0.95)';
            ctx.font = 'bold 11px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText('READY', r.x + r.w / 2, r.y + r.h - 8);
            ctx.textAlign = 'left';
          }
        }
        if (plot.weed) {
          drawWeed(ctx, r.x + 18, r.y + r.h - 14);
          drawWeed(ctx, r.x + r.w - 22, r.y + r.h - 18);
        }
        // Hover highlight on the bed under the pointer.
        if (hover && hover.col === col && hover.row === row) {
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 2.5;
          roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
          ctx.stroke();
        }
      }
    }
    // Watering splashes.
    ctx.fillStyle = 'rgba(140,210,250,0.85)';
    for (const drop of state.drops) {
      ctx.beginPath();
      ctx.arc(drop.x, drop.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function overlay(ctx, title, lines, foot) {
    ctx.fillStyle = 'rgba(12, 18, 12, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 54px ' + FONT;
    ctx.fillText(title, FIELD.width / 2, 218);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '17px ' + FONT;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 290 + i * 28));
    if (foot) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillText(foot, FIELD.width / 2, 290 + lines.length * 28 + 26);
    }
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, hover, muted) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSkyAndGround(ctx, state);
    drawBeds(ctx, state, screen === SCREEN_PLAY ? hover : null);
    if (screen !== SCREEN_TITLE) drawGardener(ctx, state);
    drawTopBar(ctx, state);
    drawPanel(ctx, state);
    drawBelt(ctx, state);
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText('muted (M)', FIELD.width - 16, FIELD.height - 12);
      ctx.textAlign = 'left';
    }
    if (screen === SCREEN_TITLE) {
      overlay(ctx, 'SUNGROVE', [
        'Till the beds. Sow the seeds. Keep the soil damp.',
        'Pick what is ripe, sell the basket, and grow through',
        'Spring, Summer, Autumn and Winter — one full year.',
        '',
        '1 Hoe · 2 Seeds · 3 Watering can · 4 Harvest',
        'Click a bed to use the tool, or walk with WASD and press Space.',
      ], best > 0 ? `Best year so far: $${best} earned — press Space or click to play` : 'Press Space or click to play');
    } else if (screen === SCREEN_PAUSED) {
      overlay(ctx, 'Paused', ['The garden waits for you.'], 'Press P or Space to keep gardening');
    } else if (screen === SCREEN_OVER) {
      overlay(ctx, 'The year is done!', [
        `You earned $${state.earned} across four seasons.`,
        `Planted ${state.planted} seeds · watered ${state.watered} times · picked ${state.harvested} crops.`,
        state.earned >= best && best > 0 ? 'A new best year!' : `Best year so far: $${best}.`,
      ], 'Press Space or click to plant a new year');
    }
  }

  // ---- hit testing for clicks, in logical coordinates ----
  function plotAt(x, y) {
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const r = plotRect(col, row);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { col, row };
      }
    }
    return null;
  }

  function uiAt(x, y, state) {
    // Tool belt.
    const bw = 150;
    const gap = 12;
    const totalW = TOOLS.length * bw + (TOOLS.length - 1) * gap;
    const x0 = (FIELD.width - totalW) / 2 - 60;
    if (y >= BELT.y && y <= BELT.y + 52) {
      for (let i = 0; i < TOOLS.length; i += 1) {
        const bx = x0 + i * (bw + gap);
        if (x >= bx && x <= bx + bw) return { kind: 'tool', index: i };
      }
    }
    // Seed pouch rows: click a row to pick that seed, click its +$ to buy one.
    let rowY = PANEL.y + 24 + 26;
    for (const type of CROP_ORDER) {
      if (x >= PANEL.x + 8 && x <= PANEL.x + PANEL.w - 8 && y >= rowY - 13 && y <= rowY + 13) {
        if (x >= PANEL.x + PANEL.w - 62) return { kind: 'buy', type };
        return { kind: 'seed', type };
      }
      rowY += 28;
    }
    // Sell button. The basket shows one line even when empty, so count at least one row.
    const shown = CROP_ORDER.filter((t) => state.harvest[t] > 0).length;
    const sellY = rowY + 30 + 24 + 26 + Math.max(shown, 1) * 26 + 8;
    if (x >= PANEL.x + 12 && x <= PANEL.x + PANEL.w - 12 && y >= sellY && y <= sellY + 36) {
      return { kind: 'sell' };
    }
    return null;
  }

  return { draw, plotAt, uiAt };
}
