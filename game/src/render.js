// Rendering for Embervale: the world, its creatures and buildings, the day/night
// light, and the whole HUD — all drawn on one canvas, no image assets.
window.EV = window.EV || {};

EV.draw = function draw(S, ctx) {
  const C = EV.CFG;
  ctx.clearRect(0, 0, C.VIEW_W, C.VIEW_H);
  if (S.mode === 'title') { EV.drawTitle(S, ctx); return; }
  const night = EV.isNight(S);
  const camX = S.cam.x, camY = S.cam.y;

  EV.drawGround(S, ctx, camX, camY);
  EV.drawPonds(S, ctx, camX, camY);

  // Depth-sorted drawables: bushes, rocks, trees, buildings, wolves, player.
  const items = [];
  S.world.bushes.forEach(function (b) { items.push({ y: b.y, f: function () { EV.drawBush(ctx, b, camX, camY); } }); });
  S.world.rocks.forEach(function (r) { items.push({ y: r.y, f: function () { EV.drawRock(ctx, r, camX, camY); } }); });
  S.world.trees.forEach(function (t) { items.push({ y: t.y, f: function () { EV.drawTree(S, ctx, t, camX, camY); } }); });
  S.buildings.forEach(function (b) { items.push({ y: b.y, f: function () { EV.drawBuilding(S, ctx, b, camX, camY); } }); });
  S.wolves.forEach(function (w) { items.push({ y: w.y, f: function () { EV.drawWolf(S, ctx, w, camX, camY); } }); });
  items.push({ y: S.player.y, f: function () { EV.drawPlayer(S, ctx, camX, camY); } });
  items.sort(function (a, b) { return a.y - b.y; });
  items.forEach(function (it) { it.f(); });

  EV.drawParticles(S, ctx, camX, camY);
  EV.drawPopups(S, ctx, camX, camY);
  if (S.buildMode && S.mode === 'play') EV.drawGhost(S, ctx, camX, camY);
  if (night) EV.drawNight(S, ctx);
  else EV.drawDayTint(S, ctx);
  EV.drawHUD(S, ctx);
  if (S.mode === 'over') EV.drawGameOver(S, ctx);
};

EV.drawGround = function drawGround(S, ctx, camX, camY) {
  const C = EV.CFG;
  ctx.fillStyle = '#5d8a46';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  // Patchwork meadow: two greens in a checker of soft blobs.
  const x0 = Math.max(0, Math.floor(camX / 120) * 120);
  const y0 = Math.max(0, Math.floor(camY / 120) * 120);
  for (let x = x0; x < camX + C.VIEW_W + 120; x += 120) {
    for (let y = y0; y < camY + C.VIEW_H + 120; y += 120) {
      const h = ((x * 31 + y * 17) % 5 + 5) % 5;
      if (h < 2) {
        ctx.fillStyle = h === 0 ? '#547e3f' : '#679a4e';
        ctx.beginPath();
        ctx.ellipse(x - camX + 60, y - camY + 60, 62, 48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = '#4c7a3d';
  S.world.tufts.forEach(function (t) {
    const sx = t.x - camX, sy = t.y - camY;
    if (sx < -10 || sx > C.VIEW_W + 10 || sy < -10 || sy > C.VIEW_H + 10) return;
    ctx.beginPath();
    ctx.moveTo(sx - 5 * t.s, sy);
    ctx.lineTo(sx - 2 * t.s, sy - 8 * t.s);
    ctx.lineTo(sx + 2 * t.s, sy - 8 * t.s);
    ctx.lineTo(sx + 5 * t.s, sy);
    ctx.fill();
  });
  S.world.flowers.forEach(function (f) {
    const sx = f.x - camX, sy = f.y - camY;
    if (sx < -6 || sx > C.VIEW_W + 6 || sy < -6 || sy > C.VIEW_H + 6) return;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c7a3d';
  });
};

EV.drawPonds = function drawPonds(S, ctx, camX, camY) {
  S.world.ponds.forEach(function (p) {
    const sx = p.x - camX, sy = p.y - camY;
    ctx.fillStyle = '#3f7fa8';
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5aa3c9';
    ctx.beginPath();
    ctx.ellipse(sx - p.rx * 0.2, sy - p.ry * 0.25, p.rx * 0.6, p.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  });
};

EV.drawTree = function drawTree(S, ctx, t, camX, camY) {
  const sx = t.x - camX, sy = t.y - camY;
  const sway = Math.sin(S.time * 1.2 + t.sway) * 2;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(sx - 4, sy - 6, 8, 20);
  const greens = t.kind === 'pine' ? ['#2e6b34', '#35803c', '#2a5e2f'] : ['#3f7d33', '#4c9140', '#37702c'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    if (t.kind === 'pine') {
      const w = 30 - i * 7, y = sy - 12 - i * 16;
      ctx.moveTo(sx + sway * (i + 1) * 0.3 - w / 2, y + 14);
      ctx.lineTo(sx + sway * (i + 1) * 0.3, y - 12);
      ctx.lineTo(sx + sway * (i + 1) * 0.3 + w / 2, y + 14);
    } else {
      ctx.arc(sx + sway * 0.3 + (i - 1) * 12, sy - 22 - i * 8, 17 - i * 3, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  if (t.hp < t.maxHp) EV.drawHpMini(ctx, sx, sy - 52, t.hp / t.maxHp);
};

EV.drawRock = function drawRock(ctx, r, camX, camY) {
  const sx = r.x - camX, sy = r.y - camY;
  ctx.fillStyle = '#8a8f9a';
  ctx.beginPath();
  ctx.moveTo(sx - 20, sy + 8);
  ctx.lineTo(sx - 14, sy - 12);
  ctx.lineTo(sx + 4, sy - 18);
  ctx.lineTo(sx + 18, sy - 6);
  ctx.lineTo(sx + 16, sy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9adb8';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy - 10);
  ctx.lineTo(sx + 2, sy - 16);
  ctx.lineTo(sx + 12, sy - 6);
  ctx.lineTo(sx - 2, sy - 2);
  ctx.closePath();
  ctx.fill();
  if (r.hp < r.maxHp) EV.drawHpMini(ctx, sx, sy - 26, r.hp / r.maxHp);
};

EV.drawBush = function drawBush(ctx, b, camX, camY) {
  const sx = b.x - camX, sy = b.y - camY;
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath();
  ctx.arc(sx - 10, sy - 4, 12, 0, Math.PI * 2);
  ctx.arc(sx + 10, sy - 4, 12, 0, Math.PI * 2);
  ctx.arc(sx, sy - 12, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5457a';
  for (let i = 0; i < Math.min(b.berries, 8); i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 11, sy - 6 + Math.sin(a) * 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.hp < b.maxHp) EV.drawHpMini(ctx, sx, sy - 30, b.hp / b.maxHp);
};

EV.drawHpMini = function drawHpMini(ctx, x, y, frac) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x - 13, y, 26, 5);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 12, y + 1, 24 * Math.max(0, frac), 3);
};

EV.drawBuilding = function drawBuilding(S, ctx, b, camX, camY) {
  const sx = b.x - camX, sy = b.y - camY;
  if (b.type === 'campfire') {
    ctx.fillStyle = '#7a7a85';
    ctx.beginPath();
    ctx.arc(sx - 12, sy + 6, 8, 0, Math.PI * 2);
    ctx.arc(sx + 12, sy + 6, 8, 0, Math.PI * 2);
    ctx.arc(sx, sy + 10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(sx - 14, sy - 2, 28, 5);
    ctx.fillRect(sx - 14, sy + 2, 28, 5);
    const fl = 1 + Math.sin(S.time * 9 + b.born) * 0.18;
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy);
    ctx.quadraticCurveTo(sx - 6, sy - 26 * fl, sx, sy - 34 * fl);
    ctx.quadraticCurveTo(sx + 6, sy - 26 * fl, sx + 10, sy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy);
    ctx.quadraticCurveTo(sx - 3, sy - 14 * fl, sx, sy - 19 * fl);
    ctx.quadraticCurveTo(sx + 3, sy - 14 * fl, sx + 5, sy);
    ctx.closePath();
    ctx.fill();
  } else if (b.type === 'wall') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(sx - 24, sy - 18, 48, 30);
    ctx.fillStyle = '#a9743c';
    ctx.fillRect(sx - 24, sy - 18, 48, 8);
    ctx.fillRect(sx - 24, sy - 2, 48, 8);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(sx - 2, sy - 18, 3, 30);
    ctx.fillRect(sx - 24, sy - 18, 4, 30);
    ctx.fillRect(sx + 20, sy - 18, 4, 30);
  } else {
    // Lean-to shelter: slanted roof on two posts, straw bed inside.
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(sx - 26, sy - 6, 6, 22);
    ctx.fillRect(sx + 20, sy - 6, 6, 22);
    ctx.fillStyle = '#b98a4e';
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy - 4);
    ctx.lineTo(sx + 32, sy - 26);
    ctx.lineTo(sx + 34, sy - 14);
    ctx.lineTo(sx - 28, sy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 12 - 6, sy - 8 - i * 4);
      ctx.lineTo(sx + i * 12 - 2, sy + 2 - i * 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(sx - 20, sy + 8, 40, 7);
  }
};

EV.drawWolf = function drawWolf(S, ctx, w, camX, camY) {
  const sx = w.x - camX, sy = w.y - camY;
  const run = EV.isNight(S) ? Math.sin(S.time * 14 + w.phase) * 3 : 0;
  const dir = S.player.x >= w.x ? 1 : -1;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  if (w.flash > 0) ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#5b5b66';
  ctx.beginPath();
  ctx.ellipse(0, -6, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, -14, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -22);
  ctx.lineTo(16, -32);
  ctx.lineTo(21, -22);
  ctx.closePath();
  ctx.moveTo(22, -22);
  ctx.lineTo(26, -32);
  ctx.lineTo(30, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#454550';
  ctx.beginPath();
  ctx.moveTo(-22, -8);
  ctx.lineTo(-34, -16 - run);
  ctx.lineTo(-30, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5b5b66';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legs = [[-14, run], [-4, -run], [8, -run], [16, run]];
  legs.forEach(function (l) {
    ctx.beginPath();
    ctx.moveTo(l[0], 2);
    ctx.lineTo(l[0] + l[1], 12);
    ctx.stroke();
  });
  ctx.fillStyle = '#ff5d4d';
  ctx.beginPath();
  ctx.arc(24, -16, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8d8de';
  ctx.beginPath();
  ctx.arc(30, -12, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (w.hp < EV.CFG.WOLF_HP) EV.drawHpMini(ctx, sx, sy - 40, w.hp / EV.CFG.WOLF_HP);
};

EV.drawPlayer = function drawPlayer(S, ctx, camX, camY) {
  const p = S.player;
  const sx = p.x - camX, sy = p.y - camY;
  const bob = p.moving ? Math.sin(S.time * 12) * 2 : 0;
  ctx.save();
  if (p.hurtT > 0 && Math.floor(S.time * 12) % 2 === 0) ctx.globalAlpha = 0.55;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green tunic, head, hair, axe swing.
  ctx.fillStyle = '#3f7d4e';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2 + bob * 0.4, 13, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(sx, sy - 16 + bob * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.arc(sx, sy - 19 + bob * 0.4, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(sx + p.face * 4, sy - 16 + bob * 0.4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Axe, swings when gathering / fighting.
  const swingA = p.swingT > 0 ? (1 - p.swingT / 0.28) * 1.8 - 0.9 : -0.5;
  ctx.save();
  ctx.translate(sx + p.face * 12, sy + bob * 0.4);
  ctx.rotate(swingA * p.face);
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.fillStyle = '#b9bec9';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(10 * p.face, -14);
  ctx.lineTo(0, -9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
};

EV.drawParticles = function drawParticles(S, ctx, camX, camY) {
  S.particles.forEach(function (pt) {
    ctx.globalAlpha = Math.max(0, pt.life * 2);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - camX, pt.y - camY, pt.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
};

EV.drawPopups = function drawPopups(S, ctx, camX, camY) {
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  S.popups.forEach(function (pp) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pp.life));
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(pp.text, pp.x - camX, pp.y - camY);
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x - camX, pp.y - camY);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
};

EV.drawGhost = function drawGhost(S, ctx, camX, camY) {
  const C = EV.CFG;
  const gx = S.mouse.wx - camX, gy = S.mouse.wy - camY;
  const ok = EV.canAfford(S, S.buildSel);
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (S.buildSel === 'campfire') {
    ctx.fillStyle = ok ? '#ff7b24' : '#ff5d4d';
    ctx.beginPath();
    ctx.arc(gx, gy, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (S.buildSel === 'wall') {
    ctx.fillStyle = ok ? '#a9743c' : '#ff5d4d';
    ctx.fillRect(gx - 24, gy - 18, 48, 30);
  } else {
    ctx.fillStyle = ok ? '#b98a4e' : '#ff5d4d';
    ctx.beginPath();
    ctx.moveTo(gx - 32, gy - 4);
    ctx.lineTo(gx + 32, gy - 26);
    ctx.lineTo(gx + 34, gy - 14);
    ctx.lineTo(gx - 28, gy + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = ok ? 'rgba(255,255,255,0.8)' : 'rgba(255,93,77,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx, gy, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  const label = C.BUILD_NAMES[S.buildSel] + (ok ? '' : ' — not enough resources');
  ctx.strokeText(label, gx + 34, gy - 24);
  ctx.fillText(label, gx + 34, gy - 24);
};

EV.drawDayTint = function drawDayTint(S, ctx) {
  const C = EV.CFG;
  const t = EV.cycleTime(S);
  if (t > C.DAY_LEN - 12) {
    const a = (t - (C.DAY_LEN - 12)) / 12 * 0.14;
    ctx.fillStyle = 'rgba(255,140,60,' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  }
};

EV.drawNight = function drawNight(S, ctx) {
  const C = EV.CFG;
  ctx.fillStyle = 'rgba(10,14,46,0.52)';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  // Warm pools of light around every campfire and a small one around Ash.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  function glow(x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, 'rgba(255,170,70,' + a + ')');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  S.buildings.forEach(function (b) {
    if (b.type === 'campfire') glow(b.x - S.cam.x, b.y - S.cam.y, C.FIRE_LIGHT + 40, 0.55);
  });
  glow(S.player.x - S.cam.x, S.player.y - S.cam.y, 90, 0.22);
  ctx.restore();
};

EV.drawHUD = function drawHUD(S, ctx) {
  const C = EV.CFG;
  const p = S.player;
  ctx.save();
  // Top-left: health and hunger bars with icons.
  EV.drawBar(ctx, 18, 16, 220, 20, p.hp / 100, '#e5484d', '#3a0d0d', '❤', 'Health ' + Math.ceil(p.hp));
  EV.drawBar(ctx, 18, 44, 220, 20, p.hunger / 100, '#f2a541', '#3a2a0d', '🍗', 'Hunger ' + Math.ceil(p.hunger));
  // Top-centre: day/night dial.
  const cx = C.VIEW_W / 2, cy = 30;
  const cycle = EV.cycleTime(S);
  const total = C.DAY_LEN + C.NIGHT_LEN;
  const frac = cycle / total;
  const night = EV.isNight(S);
  ctx.fillStyle = 'rgba(20,24,20,0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5e9c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  const ang = -Math.PI / 2 + frac * Math.PI * 2;
  const ox = cx + Math.cos(ang) * 15, oy = cy + Math.sin(ang) * 15;
  if (night) {
    ctx.fillStyle = '#f5f0d8';
    ctx.beginPath();
    ctx.arc(ox, oy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,24,20,0.9)';
    ctx.beginPath();
    ctx.arc(ox + 4, oy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(ox, oy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * 12, oy + Math.sin(a) * 12);
      ctx.lineTo(ox + Math.cos(a) * 16, oy + Math.sin(a) * 16);
      ctx.stroke();
    }
  }
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  const clockLabel = night ? 'Night' : 'Day';
  ctx.strokeText(clockLabel + ' ' + EV.dayNumber(S), cx, cy + 40);
  ctx.fillText(clockLabel + ' ' + EV.dayNumber(S), cx, cy + 40);
  // Top-right: day survived and score.
  ctx.textAlign = 'right';
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.strokeText('Day ' + EV.dayNumber(S) + ' survived', C.VIEW_W - 18, 30);
  ctx.fillText('Day ' + EV.dayNumber(S) + ' survived', C.VIEW_W - 18, 30);
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.strokeText('Score ' + EV.score(S), C.VIEW_W - 18, 54);
  ctx.fillText('Score ' + EV.score(S), C.VIEW_W - 18, 54);
  if (S.wolves.length > 0) {
    ctx.fillStyle = '#ff8a7a';
    ctx.strokeText('⚠ ' + S.wolves.length + (S.wolves.length === 1 ? ' wolf' : ' wolves') + ' near!', C.VIEW_W - 18, 78);
    ctx.fillText('⚠ ' + S.wolves.length + (S.wolves.length === 1 ? ' wolf' : ' wolves') + ' near!', C.VIEW_W - 18, 78);
  }
  // Objective line under the dial.
  const objective = EV.objectiveText(S);
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillStyle = '#fff7d6';
  ctx.strokeText(objective, cx, 82);
  ctx.fillText(objective, cx, 82);
  // Toast under the objective.
  if (S.toastT > 0) {
    ctx.globalAlpha = Math.min(1, S.toastT);
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.strokeText(S.toast, cx, 106);
    ctx.fillText(S.toast, cx, 106);
    ctx.globalAlpha = 1;
  }
  // Bottom hotbar: inventory.
  EV.drawHotbar(S, ctx);
  // Build mode banner.
  if (S.buildMode) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.strokeText('BUILD: 1 Campfire (5 wood + 3 stone) · 2 Wall (4 wood) · 3 Lean-to (8 wood + 4 stone) — click to place, B to exit', cx, C.VIEW_H - 78);
    ctx.fillText('BUILD: 1 Campfire (5 wood + 3 stone) · 2 Wall (4 wood) · 3 Lean-to (8 wood + 4 stone) — click to place, B to exit', cx, C.VIEW_H - 78);
  }
  ctx.restore();
};

EV.objectiveText = function objectiveText(S) {
  const hasFire = S.buildings.some(function (b) { return b.type === 'campfire'; });
  const hasShelter = S.buildings.some(function (b) { return b.type === 'shelter'; });
  if (!hasFire) return 'Objective: gather wood + stone • build a campfire before night';
  if (!hasShelter) return 'Objective: cook berries at the fire (C) • build a lean-to to heal';
  if (EV.isNight(S)) return 'Objective: stay in the firelight — wolves hunt at night';
  return 'Objective: gather, cook, build — survive another night';
};

EV.drawBar = function drawBar(ctx, x, y, w, h, frac, color, dark, icon, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 4, y - 4, w + 8 + 150, h + 8);
  ctx.fillStyle = dark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(icon, x + w + 8, y + h - 4);
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText(label, x + w + 34, y + h - 4);
};

EV.drawHotbar = function drawHotbar(S, ctx) {
  const C = EV.CFG;
  const p = S.player;
  const slots = [
    { icon: '🪵', label: 'Wood', n: p.wood, key: '' },
    { icon: '🪨', label: 'Stone', n: p.stone, key: '' },
    { icon: '🫐', label: 'Berries', n: p.berry, key: 'F to eat' },
    { icon: '🍖', label: 'Roast', n: p.cooked, key: 'F to eat' },
  ];
  const w = 150, h = 52, gap = 10;
  const totalW = slots.length * w + (slots.length - 1) * gap;
  let x = (C.VIEW_W - totalW) / 2;
  const y = C.VIEW_H - h - 14;
  slots.forEach(function (s) {
    ctx.fillStyle = 'rgba(20,24,20,0.6)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.font = '22px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(s.icon, x + 10, y + 30);
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s.label, x + 44, y + 22);
    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(s.n), x + 44, y + 44);
    if (s.key) {
      ctx.font = '11px Verdana, sans-serif';
      ctx.fillStyle = '#cfd2dc';
      ctx.fillText(s.key, x + 92, y + 44);
    }
    x += w + gap;
  });
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#e8e8e8';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · E / click gather & fight · B build · C cook · F eat · M mute', C.VIEW_W / 2, C.VIEW_H - 2 + 12 - 12);
};

EV.drawTitle = function drawTitle(S, ctx) {
  const C = EV.CFG;
  ctx.fillStyle = '#2c4a26';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  // Rolling hills backdrop.
  ctx.fillStyle = '#4c7a3d';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(320, 420, 640, 520);
  ctx.quadraticCurveTo(960, 620, 1280, 500);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d8a46';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(400, 520, 800, 600);
  ctx.quadraticCurveTo(1100, 660, 1280, 590);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  // Sun.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1060, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.arc(240, 600, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(240, 600, 14, 0, Math.PI * 2);
  ctx.fill();
  // Title text.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff7d6';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 6;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.strokeText('EMBERVALE', C.VIEW_W / 2, 250);
  ctx.fillText('EMBERVALE', C.VIEW_W / 2, 250);
  ctx.font = 'italic bold 30px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeText('Survive the Wilds', C.VIEW_W / 2, 300);
  ctx.fillText('Survive the Wilds', C.VIEW_W / 2, 300);
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  const lines = [
    'Gather wood, stone and berries. Build a campfire before night falls.',
    'Cook your food, raise walls, and keep the wolves out of the firelight.',
    'WASD move · E / click gather & fight · B build · C cook · F eat · M mute',
  ];
  lines.forEach(function (l, i) {
    ctx.strokeText(l, C.VIEW_W / 2, 380 + i * 32);
    ctx.fillText(l, C.VIEW_W / 2, 380 + i * 32);
  });
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillStyle = Math.floor(S.time * 2) % 2 === 0 ? '#ffd166' : '#ffffff';
  ctx.strokeText('Click or press Enter to begin', C.VIEW_W / 2, 520);
  ctx.fillText('Click or press Enter to begin', C.VIEW_W / 2, 520);
};

EV.drawGameOver = function drawGameOver(S, ctx) {
  const C = EV.CFG;
  ctx.fillStyle = 'rgba(10,8,8,0.72)';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('The wilds claim Ash...', C.VIEW_W / 2, 250);
  const st = S.overStats || { days: 1, score: 0, gathered: 0, killed: 0, built: 0 };
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  const lines = [
    'Days survived: ' + st.days,
    'Score: ' + st.score,
    'Resources gathered: ' + st.gathered + '  ·  Wolves driven off: ' + st.killed + '  ·  Built: ' + st.built,
  ];
  lines.forEach(function (l, i) {
    ctx.fillText(l, C.VIEW_W / 2, 320 + i * 36);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('Press R to try again', C.VIEW_W / 2, 470);
};
