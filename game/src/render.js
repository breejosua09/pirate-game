// Every pixel the game draws: the charted sea, the ships, the cannon arc,
// the crew and cargo panel, and the title / pause / game-over screens.
// Canvas 2D only, no images, no network. Decorative jitter uses hash2 so
// a staged screenshot is the same frame every time.
import { CANNON, CHART, CREW, FIELD, ISLANDS, PICKUP, ROCKS, SHIP } from './config.js';
import { KIND_BARREL, KIND_CHEST, KIND_CRATE } from './world.js';
import { hash2 } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const SEA_TOP = '#0e4d5c';
const SEA_DEEP = '#083344';
const PARCHMENT = '#efe3c2';
const PARCHMENT_DARK = '#d9c69a';
const INK = '#2b2118';
const CRIMSON = '#b3372e';
const GOLD = '#e8b64c';
const FOAM = 'rgba(235, 245, 240, 0.55)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PARCHMENT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 5);
  ctx.stroke();
}

function drawSea(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, SEA_TOP);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Chart grid: faint latitude and longitude lines with depth soundings.
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 80; x < FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let y = 60; y < FIELD.height; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(239, 227, 194, 0.28)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  for (let i = 0; i < 10; i += 1) {
    const x = 60 + hash2(i, 3) * (FIELD.width - 140);
    const y = 50 + hash2(i, 7) * (FIELD.height - 120);
    ctx.fillText(String(12 + Math.floor(hash2(i, 11) * 30)), x, y);
  }

  // Rolling swell: slow sine strokes that never take the helm.
  ctx.strokeStyle = 'rgba(235, 245, 240, 0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row += 1) {
    const y0 = 50 + row * 100;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 32) {
      const y = y0 + Math.sin(x * 0.012 + t * 0.7 + row * 1.7) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Dotted trade routes, charted across the sea.
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 8]);
  const routes = [
    [60, 300, 640, 120, 1220, 260],
    [80, 620, 620, 480, 1200, 640],
    [330, 60, 500, 360, 700, 680],
  ];
  for (const [x1, y1, cx, cy, x2, y2] of routes) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Compass rose, drawn on the chart.
  const cx = CHART.roseX;
  const cy = CHART.roseY;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(239, 227, 194, 0.75)';
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 34 : 22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.09) * len * 0.45, Math.sin(a - 0.09) * len * 0.45);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.09) * len * 0.45, Math.sin(a + 0.09) * len * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = CRIMSON;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -40);
  ctx.restore();

  // "Here be sea monsters" — a chart doodle in the far corner.
  ctx.save();
  ctx.translate(CHART.monsterX, CHART.monsterY);
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-14, 0, 12, Math.PI * 0.15, Math.PI * 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, -2, 10, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(30, -16);
  ctx.lineTo(26, -4);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(239, 227, 194, 0.55)';
  ctx.beginPath();
  ctx.arc(-18, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('here be monsters', -58, 26);
  ctx.restore();
}

function drawIsland(ctx, isle, t) {
  ctx.save();
  ctx.translate(isle.x, isle.y);
  // Charted outline: dashed ring around the sand.
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, isle.r + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#d9b77c';
  ctx.beginPath();
  ctx.arc(0, 0, isle.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7da05c';
  ctx.beginPath();
  ctx.arc(-isle.r * 0.3, -isle.r * 0.2, isle.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(isle.r * 0.35, isle.r * 0.25, isle.r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  // Palm trees.
  ctx.strokeStyle = '#5b4632';
  ctx.lineWidth = 3;
  const palms = [[-isle.r * 0.3, -isle.r * 0.2], [isle.r * 0.35, isle.r * 0.25], [0, -isle.r * 0.45]];
  for (const [px, py] of palms) {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 3, py - 12);
    ctx.stroke();
    ctx.fillStyle = '#4e7a3a';
    for (let f = 0; f < 4; f += 1) {
      const a = (f * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.ellipse(px + 3 + Math.cos(a) * 8, py - 12 + Math.sin(a) * 4, 8, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Island names are drawn last, over pickups and ships, so a drifting chest
// never covers the chart's lettering.
function drawIslandName(ctx, isle) {
  ctx.save();
  ctx.translate(isle.x, isle.y);
  ctx.font = 'italic bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(8, 51, 68, 0.85)';
  ctx.strokeText(isle.name, 0, isle.r + 24);
  ctx.fillStyle = PARCHMENT;
  ctx.fillText(isle.name, 0, isle.r + 24);
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.fillStyle = '#5c5a52';
  ctx.beginPath();
  ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a766a';
  ctx.beginPath();
  ctx.arc(rock.x - rock.r * 0.25, rock.y - rock.r * 0.25, rock.r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 245, 240, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rock.x, rock.y, rock.r + 4, 0.3, 2.2);
  ctx.stroke();
}

function drawWake(ctx, ship, length, t) {
  if (ship.speed < 20) return;
  const bx = ship.x - Math.cos(ship.heading) * (length / 2);
  const by = ship.y - Math.sin(ship.heading) * (length / 2);
  ctx.strokeStyle = FOAM;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const spread = (i - 1) * 0.35;
    const len = 26 + ship.speed * 0.22;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(ship.heading + spread) * len, by - Math.sin(ship.heading + spread) * len);
    ctx.stroke();
  }
}

function drawShip(ctx, x, y, heading, length, beam, sailColor, hullColor, masts, bob, flash) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 1.5);
  ctx.rotate(heading);
  // Hull with a lighter deck stripe.
  ctx.fillStyle = flash > 0 && Math.floor(flash * 20) % 2 === 0 ? '#e8e0c8' : hullColor;
  ctx.beginPath();
  ctx.moveTo(length / 2, 0);
  ctx.quadraticCurveTo(length * 0.28, -beam / 2, -length / 2, -beam * 0.32);
  ctx.quadraticCurveTo(-length * 0.55, 0, -length / 2, beam * 0.32);
  ctx.quadraticCurveTo(length * 0.28, beam / 2, length / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(239, 227, 194, 0.5)';
  ctx.fillRect(-length * 0.32, -beam * 0.2, length * 0.6, beam * 0.4);
  // Sails: billowing trapezoids on each mast, full when the wind is up.
  // They stand tall off the hull so a ship reads at a glance.
  for (let m = 0; m < masts; m += 1) {
    const mx = length * 0.18 - m * length * 0.36;
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx, 0);
    ctx.lineTo(mx, -beam * 1.35);
    ctx.stroke();
    const billow = 1 + Math.sin(bob * 1.3 + m) * 0.06;
    ctx.fillStyle = sailColor;
    ctx.strokeStyle = 'rgba(239, 227, 194, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx, -beam * 1.32);
    ctx.quadraticCurveTo(mx + beam * 0.48 * billow, -beam * 0.8, mx, -beam * 0.28);
    ctx.lineTo(mx, -beam * 1.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, beam * 1.32);
    ctx.quadraticCurveTo(mx + beam * 0.48 * billow, beam * 0.8, mx, beam * 0.28);
    ctx.lineTo(mx, beam * 1.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Stern flag.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-length * 0.48, 0);
  ctx.lineTo(-length * 0.48, -beam * 0.55);
  ctx.stroke();
  ctx.fillStyle = sailColor === CRIMSON ? '#111' : CRIMSON;
  ctx.beginPath();
  ctx.moveTo(-length * 0.48, -beam * 0.55);
  ctx.lineTo(-length * 0.48 + 14, -beam * 0.42);
  ctx.lineTo(-length * 0.48, -beam * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCannonArc(ctx, world) {
  const { player } = world.state;
  const end = world.arcEnd();
  const mx = (player.x + end.x) / 2;
  const my = (player.y + end.y) / 2;
  // The arc sags sideways off the straight line, like a shell's flight.
  const dx = end.x - player.x;
  const dy = end.y - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;
  const nx = -dy / len;
  const ny = dx / len;
  const sag = len * 0.12;
  const cx = mx + nx * sag;
  const cy = my + ny * sag;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.quadraticCurveTo(cx, cy, end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Splash ring at the predicted strike point.
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(end.x, end.y, CANNON.splashRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 244, 214, 0.9)';
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, p) {
  const bob = Math.sin(p.bob) * PICKUP.bobAmp;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (p.kind === KIND_CHEST) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-13, -3, 26, 5);
    ctx.fillStyle = '#f6d47c';
    ctx.beginPath();
    ctx.arc(0, -1, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === KIND_BARREL) {
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -5, 10, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 5, 10, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#a9803e';
    ctx.fillRect(-12, -10, 24, 20);
    ctx.strokeStyle = '#5b4632';
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -10, 24, 20);
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(12, 10);
    ctx.moveTo(12, -10);
    ctx.lineTo(-12, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBalls(ctx, balls) {
  for (const b of balls) {
    if (!b.active) continue;
    if (b.splashT > 0) {
      const k = 1 - b.splashT / 0.5;
      ctx.strokeStyle = `rgba(235, 245, 240, ${0.8 * (1 - k)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6 + k * 22, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#1c1a17';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function drawWindCompass(ctx, wind, x, y) {
  panel(ctx, x, y, 132, 46);
  ctx.save();
  ctx.translate(x + 24, y + 23);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  const a = wind.dir;
  ctx.fillStyle = CRIMSON;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
  ctx.lineTo(Math.cos(a + 2.5) * 6, Math.sin(a + 2.5) * 6);
  ctx.lineTo(Math.cos(a - 2.5) * 6, Math.sin(a - 2.5) * 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round((((wind.dir * 180) / Math.PI) % 360 + 360) % 360 / 45) % 8;
  ctx.fillText(`WIND ${dirs[idx]}`, x + 46, y + 19);
  const strength = Math.round(wind.strength * 10 + (wind.gust > 0 ? 2 : 0));
  ctx.font = '11px Georgia, serif';
  ctx.fillText(`force ${Math.min(12, strength)}/12${wind.gust > 0 ? ' gust!' : ''}`, x + 46, y + 35);
}

function drawHud(ctx, world, screen) {
  const s = world.state;
  const p = s.player;
  // Top-left: hull hearts (ships) + hull bar.
  panel(ctx, 12, 10, 218, 52);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE SALT LEDGER', 24, 28);
  for (let i = 0; i < SHIP.ships; i += 1) {
    const hx = 28 + i * 26;
    const hy = 46;
    ctx.fillStyle = i < s.ships ? CRIMSON : 'rgba(43, 33, 24, 0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 5);
    ctx.bezierCurveTo(hx - 8, hy - 4, hx - 3, hy - 10, hx, hy - 4);
    ctx.bezierCurveTo(hx + 3, hy - 10, hx + 8, hy - 4, hx, hy + 5);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(43, 33, 24, 0.25)';
  ctx.fillRect(112, 36, 104, 10);
  ctx.fillStyle = p.hull > 30 ? '#4e7a3a' : CRIMSON;
  ctx.fillRect(112, 36, 104 * Math.max(0, p.hull / SHIP.hull), 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(112, 36, 104, 10);
  ctx.fillStyle = INK;
  ctx.font = '11px Georgia, serif';
  ctx.fillText(`${Math.ceil(Math.max(0, p.hull))} hull`, 112, 58);

  // Top-centre: score and gold.
  panel(ctx, FIELD.width / 2 - 130, 10, 260, 52);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`SCORE ${s.score}`, FIELD.width / 2, 34);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`⚓ ${s.gold} gold  ·  ${s.sunk} ships sunk`, FIELD.width / 2, 52);

  // Top-right: wave + wind.
  panel(ctx, FIELD.width - 244, 10, 232, 52);
  ctx.fillStyle = INK;
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`WAVE ${s.wave}`, FIELD.width - 24, 30);
  ctx.font = '12px Georgia, serif';
  const foes = s.enemies.filter((e) => e.active && e.sinkT <= 0).length;
  ctx.fillText(foes > 0 ? `${foes} foe${foes > 1 ? 's' : ''} on the sea` : s.waveActive ? 'clearing the sea…' : 'the sea is calm', FIELD.width - 24, 50);
  drawWindCompass(ctx, s.wind, FIELD.width - 244, 68);

  // Bottom: crew stations + cargo panel.
  const px = 12;
  const py = FIELD.height - 66;
  panel(ctx, px, py, 560, 54);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('CREW  [1] SAILS   [2] GUNS   [3] REPAIRS', px + 12, py + 18);
  const stations = [['SAILS', s.crew.sails, '#2e6f8e'], ['GUNS', s.crew.guns, CRIMSON], ['REPAIR', s.crew.repair, '#4e7a3a']];
  stations.forEach(([label, count, color], i) => {
    const bx = px + 14 + i * 150;
    ctx.fillStyle = 'rgba(43, 33, 24, 0.25)';
    ctx.fillRect(bx, py + 26, 96, 9);
    ctx.fillStyle = color;
    ctx.fillRect(bx, py + 26, (96 * count) / CREW.total, 9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, py + 26, 96, 9);
    ctx.fillStyle = INK;
    ctx.font = '11px Georgia, serif';
    ctx.fillText(`${label} ${count}`, bx, py + 48);
  });
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(`CARGO ${s.cargo}t`, px + 470, py + 18);
  ctx.font = '11px Georgia, serif';
  const penalty = Math.round(s.cargo * PICKUP.cargoPerTon * 100);
  ctx.fillText(penalty > 0 ? `speed −${penalty}%` : 'hold empty', px + 470, py + 34);
  ctx.fillText(s.powderT > 0 ? `powder ×0.65 (${Math.ceil(s.powderT)}s)` : 'powder: none', px + 470, py + 48);

  // Sail indicator + reload bar, bottom-right.
  panel(ctx, FIELD.width - 212, py, 200, 54);
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SAIL ${['FURLED', 'HALF', 'FULL'][p.sail]}  [W/S]`, FIELD.width - 200, py + 18);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.25)';
  ctx.fillRect(FIELD.width - 200, py + 26, 176, 9);
  const reloadFrac = 1 - Math.max(0, p.reload) / Math.max(0.01, world.playerReloadTime());
  ctx.fillStyle = reloadFrac >= 1 ? GOLD : '#8a6d3b';
  ctx.fillRect(FIELD.width - 200, py + 26, 176 * Math.min(1, reloadFrac), 9);
  ctx.strokeStyle = INK;
  ctx.strokeRect(FIELD.width - 200, py + 26, 176, 9);
  ctx.fillStyle = INK;
  ctx.font = '11px Georgia, serif';
  ctx.fillText(reloadFrac >= 1 ? 'CANNONS READY — click to fire' : 'reloading…', FIELD.width - 200, py + 48);

  // Wave banner across the middle.
  if (s.bannerT > 0 && screen === SCREEN_PLAY) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.bannerT);
    ctx.fillStyle = INK;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(239, 227, 194, 0.9)';
    ctx.shadowBlur = 12;
    ctx.fillText(s.banner, FIELD.width / 2, 150);
    ctx.restore();
  }
}

function drawScreenTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(8, 40, 52, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('BLACKTIDE LEDGER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('a wind, cargo & cannon duel on a charted sea', FIELD.width / 2, 252);
  panel(ctx, FIELD.width / 2 - 300, 300, 600, 148);
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Sail with the wind, mind your cargo, and sink every sail', FIELD.width / 2, 330);
  ctx.fillText('that answers your flag. Six waves stand between you', FIELD.width / 2, 354);
  ctx.fillText('and the richest ledger on the Spanish Main.', FIELD.width / 2, 378);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('A / D or ← / →  helm      W / S  sails      Mouse aim, Click / Space  fire', FIELD.width / 2, 410);
  ctx.fillText('1 / 2 / 3  shift crew      P  pause      M  sound', FIELD.width / 2, 432);
  ctx.fillStyle = CRIMSON;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('PRESS ENTER OR CLICK TO SET SAIL', FIELD.width / 2, 500);
  if (best > 0) {
    ctx.fillStyle = PARCHMENT;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best ledger so far: ${best} gold`, FIELD.width / 2, 540);
  }
}

function drawScreenPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 40, 52, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('BECALMED', FIELD.width / 2, 330);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Press P or Enter to sail on', FIELD.width / 2, 370);
}

function drawScreenOver(ctx, world, best) {
  const s = world.state;
  ctx.fillStyle = 'rgba(8, 40, 52, 0.65)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 300, 170, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = CRIMSON;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('THE LEDGER CLOSES', FIELD.width / 2, 240);
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`FINAL SCORE  ${s.score}`, FIELD.width / 2, 300);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${s.gold} gold plundered  ·  ${s.sunk} ships sunk  ·  reached wave ${s.wave}`, FIELD.width / 2, 338);
  ctx.fillText(`cargo carried home: ${s.cargo} tons`, FIELD.width / 2, 366);
  ctx.fillStyle = s.score >= best && s.score > 0 ? '#4e7a3a' : INK;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(s.score >= best && s.score > 0 ? 'A NEW BEST LEDGER!' : `Best ledger: ${best}`, FIELD.width / 2, 404);
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('PRESS ENTER TO SAIL AGAIN', FIELD.width / 2, 452);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function draw(world, screen, best) {
    resize();
    const s = world.state;
    const t = s.elapsed;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawSea(ctx, t);
    for (const isle of ISLANDS) drawIsland(ctx, isle, t);
    for (const rock of ROCKS) drawRock(ctx, rock);
    for (const p of s.pickups) if (p.active) drawPickup(ctx, p);
    drawWake(ctx, s.player, SHIP.length, t);
    for (const e of s.enemies) {
      if (!e.active) continue;
      drawWake(ctx, e, e.kind === 'brig' ? 62 : 52, t);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawCannonArc(ctx, world);
    // Sinking ships go down listing, then under.
    for (const e of s.enemies) {
      if (!e.active) continue;
      const spec = e.kind === 'brig' ? { length: 62, beam: 25, sail: '#3d2b4f', hull: '#2e2118', masts: 2 } : { length: 52, beam: 22, sail: '#1c1a17', hull: '#33261a', masts: 1 };
      const sinkK = e.sinkT > 0 ? 1 - e.sinkT / 1.2 : 0;
      ctx.save();
      if (sinkK > 0) {
        ctx.globalAlpha = 1 - sinkK;
        ctx.translate(e.x, e.y);
        ctx.rotate(sinkK * 0.5);
        ctx.translate(-e.x, -e.y);
      }
      drawShip(ctx, e.x, e.y, e.heading, spec.length, spec.beam, spec.sail, spec.hull, spec.masts, t * 1.4 + e.x, e.hitFlash);
      ctx.restore();
    }
    const blink = s.player.invulnerable > 0 && Math.floor(t * 8) % 2 === 0;
    if (!blink) drawShip(ctx, s.player.x, s.player.y, s.player.heading, SHIP.length, SHIP.beam, CRIMSON, '#4a2f1d', 2, t * 1.6, s.player.hitFlash);
    drawBalls(ctx, s.balls);
    for (const isle of ISLANDS) drawIslandName(ctx, isle);
    drawHud(ctx, world, screen);
    if (screen === SCREEN_TITLE) drawScreenTitle(ctx, world, best);
    else if (screen === SCREEN_PAUSED) drawScreenPaused(ctx);
    else if (screen === SCREEN_OVER) drawScreenOver(ctx, world, best);
  }

  // Logical (field) coordinates of a client point over the canvas.
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const py = (clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  return { draw, resize, toField };
}
