// Ember Isle — everything on screen: the island, its creatures, the night, the HUD.
import {
  BUILD_KIND, COLORS, DAY_END, DAY_LENGTH, DUSK_END, FIRE_LIGHT_R,
  GATHER_RANGE, ISLAND_R, NIGHT_END, NODE_KIND, SAND_R,
} from './config.js';

const VIEW_W = 1280;
const VIEW_H = 800;

function lerp(a, b, t) { return a + (b - a) * t; }

function drawPine(ctx, x, y, s, t) {
  const sway = Math.sin(t * 0.9 + x * 0.01) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-2.5 * s, -2 * s, 5 * s, 10 * s);
  ctx.fillStyle = COLORS.pine;
  for (let i = 0; i < 3; i += 1) {
    const w = (26 - i * 7) * s;
    const yy = (-8 - i * 12) * s;
    ctx.beginPath();
    ctx.moveTo(-w / 2, yy + 10 * s);
    ctx.lineTo(0, yy - 8 * s);
    ctx.lineTo(w / 2, yy + 10 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.pineLight;
  ctx.beginPath();
  ctx.moveTo(-6 * s, -30 * s);
  ctx.lineTo(0, -40 * s);
  ctx.lineTo(6 * s, -30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPalm(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = COLORS.palmTrunk;
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6 * s, -14 * s, 10 * s, -26 * s);
  ctx.stroke();
  ctx.fillStyle = COLORS.palmLeaf;
  for (let i = 0; i < 6; i += 1) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t + i) * 0.05;
    ctx.beginPath();
    ctx.moveTo(10 * s, -26 * s);
    ctx.quadraticCurveTo(
      10 * s + Math.cos(a) * 20 * s, -26 * s + Math.sin(a) * 20 * s - 4 * s,
      10 * s + Math.cos(a) * 30 * s, -26 * s + Math.sin(a) * 30 * s + 8 * s,
    );
    ctx.quadraticCurveTo(
      10 * s + Math.cos(a) * 16 * s, -26 * s + Math.sin(a) * 16 * s + 4 * s,
      10 * s, -26 * s,
    );
    ctx.fill();
  }
  ctx.fillStyle = '#8a6a3a';
  ctx.beginPath(); ctx.arc(8 * s, -22 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14 * s, -20 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRock(ctx, x, y, s) {
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y + 8 * s);
  ctx.lineTo(x - 10 * s, y - 10 * s);
  ctx.lineTo(x + 6 * s, y - 14 * s);
  ctx.lineTo(x + 16 * s, y - 2 * s);
  ctx.lineTo(x + 12 * s, y + 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 8 * s);
  ctx.lineTo(x + 4 * s, y - 12 * s);
  ctx.lineTo(x + 12 * s, y - 2 * s);
  ctx.lineTo(x - 2 * s, y + 4 * s);
  ctx.closePath();
  ctx.fill();
}

function drawBerryBush(ctx, x, y, s, t) {
  ctx.fillStyle = COLORS.berryBush;
  ctx.beginPath(); ctx.arc(x - 8 * s, y + 2 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 8 * s, y + 2 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 7 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.berry;
  const bob = Math.sin(t * 2 + x) * 1.2;
  for (const [dx, dy] of [[-8, -2], [6, -8], [10, 4], [-2, 6]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s + bob, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNode(ctx, node, t) {
  if (node.hits <= 0) {
    // Spent node: a stump or picked bush.
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath(); ctx.arc(node.x, node.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.grassDark;
    ctx.beginPath(); ctx.arc(node.x, node.y, 4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const s = 1;
  if (node.kind === NODE_KIND.PINE) drawPine(ctx, node.x, node.y, s, t);
  else if (node.kind === NODE_KIND.PALM) drawPalm(ctx, node.x, node.y, s, t);
  else if (node.kind === NODE_KIND.ROCK) drawRock(ctx, node.x, node.y, s);
  else drawBerryBush(ctx, node.x, node.y, s, t);
  // Fewer hits left: the node looks thinner.
  if (node.hits < node.maxHits) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.arc(node.x, node.y - 14, 14, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFire(ctx, b, t) {
  ctx.fillStyle = COLORS.fireStone;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 16, b.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.fireWood;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(b.x - 10, b.y + 4); ctx.lineTo(b.x + 10, b.y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x - 10, b.y - 4); ctx.lineTo(b.x + 10, b.y + 4); ctx.stroke();
  const fl = 1 + Math.sin(t * 9 + b.x) * 0.18 + Math.sin(t * 23) * 0.08;
  ctx.fillStyle = COLORS.flame;
  ctx.beginPath();
  ctx.moveTo(b.x - 9, b.y + 2);
  ctx.quadraticCurveTo(b.x - 10, b.y - 18 * fl, b.x, b.y - 26 * fl);
  ctx.quadraticCurveTo(b.x + 10, b.y - 18 * fl, b.x + 9, b.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.flameCore;
  ctx.beginPath();
  ctx.moveTo(b.x - 5, b.y + 2);
  ctx.quadraticCurveTo(b.x - 5, b.y - 10 * fl, b.x, b.y - 15 * fl);
  ctx.quadraticCurveTo(b.x + 5, b.y - 10 * fl, b.x + 5, b.y + 2);
  ctx.closePath();
  ctx.fill();
  // Warm light pool on the ground.
  const g = ctx.createRadialGradient(b.x, b.y, 8, b.x, b.y, FIRE_LIGHT_R);
  g.addColorStop(0, 'rgba(255, 170, 60, 0.30)');
  g.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(b.x, b.y, FIRE_LIGHT_R, 0, Math.PI * 2); ctx.fill();
}

function drawShelter(ctx, b) {
  ctx.fillStyle = COLORS.shelterDark;
  ctx.beginPath();
  ctx.moveTo(b.x - 26, b.y + 14);
  ctx.lineTo(b.x - 18, b.y - 18);
  ctx.lineTo(b.x + 18, b.y - 18);
  ctx.lineTo(b.x + 26, b.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shelter;
  ctx.beginPath();
  ctx.moveTo(b.x - 22, b.y + 12);
  ctx.lineTo(b.x, b.y - 26);
  ctx.lineTo(b.x + 22, b.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a2016';
  ctx.beginPath();
  ctx.moveTo(b.x - 8, b.y + 12);
  ctx.lineTo(b.x, b.y - 8);
  ctx.lineTo(b.x + 8, b.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x - 20, b.y - 18); ctx.lineTo(b.x - 28, b.y + 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + 20, b.y - 18); ctx.lineTo(b.x + 28, b.y + 14); ctx.stroke();
}

function drawPlayer(ctx, p, t) {
  const bob = Math.sin(t * 6) * 1.5;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = COLORS.playerPants;
  ctx.fillRect(-7, 4, 5, 9);
  ctx.fillRect(2, 4, 5, 9);
  // Body.
  ctx.fillStyle = COLORS.playerShirt;
  ctx.beginPath(); ctx.arc(0, -2, 11, 0, Math.PI * 2); ctx.fill();
  // Head.
  ctx.fillStyle = COLORS.playerSkin;
  ctx.beginPath(); ctx.arc(0, -16, 9, 0, Math.PI * 2); ctx.fill();
  // Hair.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(0, -18, 9, Math.PI, Math.PI * 2); ctx.fill();
  // Facing eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(Math.cos(p.facing) * 5, -16 + Math.sin(p.facing) * 3, 2, 0, Math.PI * 2);
  ctx.fill();
  // Club in hand.
  if (p.inv.club) {
    ctx.save();
    ctx.translate(Math.cos(p.facing) * 12, -2 + Math.sin(p.facing) * 10);
    ctx.rotate(p.facing + (p.swing > 0 ? -1.1 + (1 - p.swing / 0.35) * 2.2 : 0.5));
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(-2, -14, 4, 22);
    ctx.restore();
  }
  // Swing arc.
  if (p.swing > 0) {
    const k = 1 - p.swing / 0.35;
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, p.facing - 1.2 + k * 2.4, p.facing - 0.7 + k * 2.4);
    ctx.stroke();
  }
  ctx.restore();

  // Gathering progress ring.
  if (p.gather) {
    const gx = p.gather.node.x;
    const gy = p.gather.node.y - 34;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(gx, gy, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(gx, gy, 16, -Math.PI / 2, -Math.PI / 2 + p.gather.progress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawWolf(ctx, w, t) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 8, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  const run = w.state === 'chase' ? Math.sin(t * 14 + w.phase) * 2 : 0;
  ctx.fillStyle = w.state === 'flee' ? '#9a9da4' : COLORS.wolf;
  // Body.
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Head + snout (faces left/right by movement; keep it simple: faces the player side).
  ctx.beginPath(); ctx.arc(-14, -3, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-21, 0, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // Ears.
  ctx.fillStyle = COLORS.wolfDark;
  ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-16, -14); ctx.lineTo(-12, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-8, -15); ctx.lineTo(-4, -9); ctx.closePath(); ctx.fill();
  // Tail.
  ctx.strokeStyle = COLORS.wolfDark;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(15, -2); ctx.quadraticCurveTo(22, -6 + run, 24, 0); ctx.stroke();
  // Legs.
  ctx.strokeStyle = COLORS.wolfDark;
  ctx.lineWidth = 3;
  for (const lx of [-8, -2, 6, 12]) {
    ctx.beginPath(); ctx.moveTo(lx, 6); ctx.lineTo(lx + run * 0.4, 11); ctx.stroke();
  }
  // Glowing eyes.
  ctx.fillStyle = COLORS.wolfEye;
  ctx.beginPath(); ctx.arc(-16, -5, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-11, -5, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawTerrain(ctx, world, random, t) {
  // Open water with slow waves.
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(-2000, -2000, 4000, 4000);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const a = i * 0.7;
    const r = ISLAND_R + 30 + (i % 5) * 26;
    const x = Math.cos(a + t * 0.05) * r;
    const y = Math.sin(a + t * 0.05) * r;
    ctx.beginPath();
    ctx.arc(x, y, 14 + (i % 3) * 6, 0.3, Math.PI - 0.6);
    ctx.stroke();
  }
  // Sand ring, then grass.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.arc(0, 0, ISLAND_R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sandWet;
  ctx.beginPath(); ctx.arc(0, 0, ISLAND_R - 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.grass;
  ctx.beginPath(); ctx.arc(0, 0, SAND_R, 0, Math.PI * 2); ctx.fill();
  // Grass patches and tufts (stable per coordinate).
  for (let gx = -800; gx <= 800; gx += 44) {
    for (let gy = -800; gy <= 800; gy += 44) {
      if (Math.hypot(gx, gy) > SAND_R - 20) continue;
      const h = random.hash2(gx, gy);
      if (h < 0.08) {
        ctx.fillStyle = h < 0.04 ? COLORS.grassDark : COLORS.grassLight;
        ctx.beginPath(); ctx.arc(gx + h * 30, gy + h * 20, 10 + h * 16, 0, Math.PI * 2); ctx.fill();
      } else if (h > 0.93) {
        ctx.strokeStyle = COLORS.grassDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
        ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 8);
        ctx.moveTo(gx + 8, gy + 2); ctx.lineTo(gx + 11, gy - 6);
        ctx.stroke();
      }
    }
  }
}

// The night overlay is painted on its own canvas so the lit holes can be
// punched out of it (overlapping lights must not darken each other).
const nightCanvas = document.createElement('canvas');
nightCanvas.width = VIEW_W;
nightCanvas.height = VIEW_H;
const nightCtx = nightCanvas.getContext('2d');

function punchLight(ctx2d, sx, sy, r) {
  const g = ctx2d.createRadialGradient(sx, sy, r * 0.35, sx, sy, r);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx2d.fillStyle = g;
  ctx2d.beginPath();
  ctx2d.arc(sx, sy, r, 0, Math.PI * 2);
  ctx2d.fill();
}

// Screen-space night: a dark overlay with soft holes around the survivor and
// every campfire, then stars and fireflies on top of it.
function drawNight(ctx, world, player, t, camX, camY) {
  const time = world.state.time;
  let alpha = 0;
  if (time >= DUSK_END && time < NIGHT_END) alpha = 0.62;
  else if (time >= DAY_END && time < DUSK_END) alpha = 0.28 * ((time - DAY_END) / (DUSK_END - DAY_END));
  else if (time >= NIGHT_END) alpha = 0.62 * (1 - (time - NIGHT_END) / (DAY_LENGTH - NIGHT_END));
  if (alpha <= 0.01) {
    if (world.state.phase === 'dusk') {
      ctx.fillStyle = `rgba(224, 123, 57, ${0.10 * ((time - DAY_END) / (DUSK_END - DAY_END))})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    return;
  }
  nightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  nightCtx.globalCompositeOperation = 'source-over';
  nightCtx.fillStyle = `rgba(8, 14, 34, ${alpha})`;
  nightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  nightCtx.globalCompositeOperation = 'destination-out';
  punchLight(nightCtx, player.state.x - camX, player.state.y - camY, 175);
  for (const b of world.state.buildings) {
    if (b.kind === BUILD_KIND.FIRE) punchLight(nightCtx, b.x - camX, b.y - camY, FIRE_LIGHT_R + 45);
  }
  nightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightCanvas, 0, 0);
  // Stars and fireflies once it is properly dark.
  if (world.state.phase === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i += 1) {
      const sx = (i * 173 + 41) % VIEW_W;
      const sy = (i * 311 + 97) % VIEW_H;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    const px = player.state.x - camX;
    const py = player.state.y - camY;
    ctx.fillStyle = 'rgba(255, 220, 110, 0.9)';
    for (let i = 0; i < 12; i += 1) {
      const fx = px + Math.sin(t * 0.7 + i * 2.1) * 180;
      const fy = py + Math.cos(t * 0.5 + i * 1.7) * 130;
      ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 2 + i));
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBuildGhost(ctx, player, world, pointer) {
  if (!player.state.buildMode || !pointer) return;
  const ok = world.terrainAt(pointer.x, pointer.y) !== 'water'
    && world.canAfford(player.state.buildSel, player.state.inv);
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = ok ? '#ffffff' : '#ff5a4d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.9;
  if (player.state.buildSel === BUILD_KIND.FIRE) {
    ctx.fillStyle = COLORS.flame;
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y - 6, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = COLORS.shelter;
    ctx.beginPath();
    ctx.moveTo(pointer.x - 18, pointer.y + 10);
    ctx.lineTo(pointer.x, pointer.y - 16);
    ctx.lineTo(pointer.x + 18, pointer.y + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = COLORS.barBg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

function drawHUD(ctx, world, player, screen) {
  const pad = 14;
  const w = 300;
  ctx.fillStyle = COLORS.hudBg;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, 108, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`EMBER ISLE — Day ${world.state.day} of 5`, pad + 12, pad + 22);
  bar(ctx, pad + 12, pad + 30, w - 24, 16, player.state.health / 100, COLORS.barHealth, `HP ${Math.ceil(player.state.health)}`);
  bar(ctx, pad + 12, pad + 50, w - 24, 16, player.state.hunger / 100, COLORS.barHunger, `Food ${Math.ceil(player.state.hunger)}`);
  // Moon / sun dial.
  const dialX = pad + 12;
  const dialY = pad + 92;
  const frac = world.state.time / DAY_LENGTH;
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(dialX + 10, dialY, 11, 0, Math.PI * 2); ctx.stroke();
  const da = -Math.PI / 2 + frac * Math.PI * 2;
  ctx.fillStyle = world.state.phase === 'night' ? '#e8e4c8' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(dialX + 10 + Math.cos(da) * 11, dialY + Math.sin(da) * 11, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(world.state.phase === 'night' ? 'Night — wolves are out' : world.state.phase === 'dusk' ? 'Dusk — get to your fire' : world.state.phase === 'dawn' ? 'Dawn — you made it' : 'Daylight — gather and build', dialX + 30, dialY + 4);

  // Inventory (bottom-left): plain text labels so the HUD reads in any font.
  const inv = player.state.inv;
  const items = [
    ['Wood', inv.wood], ['Stone', inv.stone], ['Berry', inv.berry], ['Meat', inv.meat],
    ['Shelter', world.state.buildings.filter((b) => b.kind === BUILD_KIND.SHELTER).length],
    ['Fire', world.state.buildings.filter((b) => b.kind === BUILD_KIND.FIRE).length],
  ];
  ctx.fillStyle = COLORS.hudBg;
  ctx.beginPath();
  ctx.roundRect(pad, VIEW_H - 56, 62 * items.length + 12, 42, 10);
  ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif';
  items.forEach(([label, n], i) => {
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(`${label} ${n}`, pad + 12 + i * 62, VIEW_H - 30);
  });
  // Club + score (bottom-right).
  ctx.fillStyle = COLORS.hudBg;
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 250, VIEW_H - 56, 236, 42, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${inv.club ? 'Club ready' : 'No club — C crafts (3 wood)'}`, VIEW_W - 26, VIEW_H - 36);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Score ${player.totalScore()} · Gathered ${player.state.score.gathered} · Wolves driven off ${player.state.score.driven}`, VIEW_W - 26, VIEW_H - 18);
  ctx.textAlign = 'left';

  // Build menu.
  if (player.state.buildMode) {
    ctx.fillStyle = COLORS.hudBg;
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 190, VIEW_H - 120, 380, 52, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1 Campfire — 5 wood, 3 stone      2 Shelter — 8 wood, 2 stone', VIEW_W / 2, VIEW_H - 100);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Click a spot on the island to build · B to cancel', VIEW_W / 2, VIEW_H - 80);
    ctx.textAlign = 'left';
  }

  // Sleep hint.
  if (world.state.phase === 'night' && world.nearShelter(player.state.x, player.state.y)) {
    ctx.fillStyle = COLORS.hudBg;
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 150, 70, 300, 34, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hold E to sleep in the shelter', VIEW_W / 2, 92);
    ctx.textAlign = 'left';
  }
  void screen;
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.hudText;
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 70);
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(lines[0], VIEW_W / 2, VIEW_H / 2 - 28);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '16px system-ui, sans-serif';
  lines.slice(1).forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, VIEW_H / 2 + 6 + i * 26);
  });
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function render(world, player, wolves, screen, pointer, random, t) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    // Camera follows the player, clamped to the island.
    const camX = Math.max(-ISLAND_R - 200, Math.min(ISLAND_R + 200, player.state.x)) - VIEW_W / 2;
    const camY = Math.max(-ISLAND_R - 200, Math.min(ISLAND_R + 200, player.state.y)) - VIEW_H / 2;
    ctx.save();
    ctx.translate(-camX, -camY);
    drawTerrain(ctx, world, random, t);
    // Sort drawables by y so nearer things overlap further ones.
    const draws = [];
    for (const n of world.state.nodes) draws.push({ y: n.y, fn: () => drawNode(ctx, n, t) });
    for (const b of world.state.buildings) {
      draws.push({ y: b.y, fn: () => (b.kind === BUILD_KIND.FIRE ? drawFire(ctx, b, t) : drawShelter(ctx, b)) });
    }
    for (const w of wolves.list) if (w.active) draws.push({ y: w.y, fn: () => drawWolf(ctx, w, t) });
    draws.push({ y: player.state.y, fn: () => drawPlayer(ctx, player.state, t) });
    draws.sort((a, b) => a.y - b.y);
    for (const d of draws) d.fn();
    drawBuildGhost(ctx, player, world, pointer);
    ctx.restore();
    drawNight(ctx, world, player, t, camX, camY);

    // Rescue boat on the win screen.
    if (screen === 'win') {
      ctx.save();
      ctx.translate(VIEW_W / 2, 150 + Math.sin(t * 1.2) * 4);
      ctx.fillStyle = '#dfe8ee';
      ctx.beginPath();
      ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(52, 22); ctx.lineTo(-52, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c94f38';
      ctx.fillRect(-8, -34, 5, 34);
      ctx.beginPath(); ctx.moveTo(-3, -34); ctx.lineTo(26, -22); ctx.lineTo(-3, -12); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    if (screen !== 'title') drawHUD(ctx, world, player, screen);

    if (screen === 'title') {
      overlay(ctx, 'EMBER ISLE', [
        'Shipwrecked. Gather by day, build before dark, hold off the wolves.',
        'Survive 5 nights and the rescue boat will spot your campfire smoke.',
        '',
        'WASD / arrows — move      E — gather / sleep      Q — eat',
        'C — craft a club      B — build      Click — gather / swing / place',
        '',
        'Press SPACE to begin',
      ], '#ffd94d');
    } else if (screen === 'pause') {
      overlay(ctx, 'PAUSED', ['Take a breath. The island waits.', '', 'P — resume      R — restart'], '#9fc3e8');
    } else if (screen === 'win') {
      overlay(ctx, 'RESCUED!', [
        `You survived 5 nights on Ember Isle. Score ${player.totalScore()}.`,
        `Gathered ${player.state.score.gathered} · Built ${player.state.score.built} · Wolves driven off ${player.state.score.driven}`,
        '',
        'R — play again',
      ], '#7ddc8a');
    } else if (screen === 'over') {
      overlay(ctx, 'THE ISLE CLAIMS YOU', [
        `You lasted ${world.state.day - 1} night${world.state.day - 1 === 1 ? '' : 's'}. Score ${player.totalScore()}.`,
        '',
        'R — try again',
      ], '#e8912d');
    }
  }
  return { render };
}
