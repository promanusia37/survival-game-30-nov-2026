// Player state and survival simulation for Embervale: movement, hunger, cold,
// health, wolf behaviour and the day counter. Pure logic — drawing lives in render.js.
window.EV = window.EV || {};

EV.newGame = function newGame(seed) {
  const C = EV.CFG;
  const world = EV.generateWorld(seed);
  return {
    seed: seed,
    time: 0,
    mode: 'title',           // 'title' | 'play' | 'over'
    frozen: false,           // staged screenshots freeze the sim
    world: world,
    player: {
      x: world.spawn.x, y: world.spawn.y, hp: 100, hunger: 100,
      wood: 0, stone: 0, berry: 0, cooked: 0,
      face: 1, swing: 0, swingT: 0, moving: false, hurtT: 0,
    },
    wolves: [],
    buildings: [],
    popups: [],
    particles: [],
    stats: { gathered: 0, killed: 0, built: 0, cooked: 0 },
    buildMode: false,
    buildSel: 'campfire',
    mouse: { x: 640, y: 360, wx: world.spawn.x, wy: world.spawn.y },
    keys: {},
    cam: { x: world.spawn.x - C.VIEW_W / 2, y: world.spawn.y - C.VIEW_H / 2 },
    actionCool: 0,
    wolfTimer: 0,
    nightAnnounced: false,
    toast: '',
    toastT: 0,
    muted: false,
    overStats: null,
  };
};

EV.cycleTime = function cycleTime(S) {
  const C = EV.CFG;
  return S.time % (C.DAY_LEN + C.NIGHT_LEN);
};

EV.isNight = function isNight(S) {
  return EV.cycleTime(S) >= EV.CFG.DAY_LEN;
};

EV.dayNumber = function dayNumber(S) {
  const C = EV.CFG;
  return Math.floor(S.time / (C.DAY_LEN + C.NIGHT_LEN)) + 1;
};

EV.score = function score(S) {
  return (EV.dayNumber(S) - 1) * 100 + S.stats.gathered * 2 + S.stats.killed * 25 + S.stats.built * 15;
};

EV.spawnWolf = function spawnWolf(S) {
  const C = EV.CFG;
  const p = S.player;
  const ang = Math.random() * Math.PI * 2;
  const dist = 560 + Math.random() * 180;
  let x = p.x + Math.cos(ang) * dist;
  let y = p.y + Math.sin(ang) * dist;
  x = Math.max(60, Math.min(C.WORLD_W - 60, x));
  y = Math.max(60, Math.min(C.WORLD_H - 60, y));
  S.wolves.push({ x: x, y: y, hp: C.WOLF_HP, cool: 0, biteT: 0, phase: Math.random() * 6.28, flash: 0 });
};

EV.updatePlayer = function updatePlayer(S, dt) {
  const C = EV.CFG;
  const p = S.player;
  if (p.swingT > 0) p.swingT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (S.actionCool > 0) S.actionCool -= dt;

  // Movement from WASD / arrows.
  let mx = 0, my = 0;
  if (S.keys['KeyW'] || S.keys['ArrowUp']) my -= 1;
  if (S.keys['KeyS'] || S.keys['ArrowDown']) my += 1;
  if (S.keys['KeyA'] || S.keys['ArrowLeft']) mx -= 1;
  if (S.keys['KeyD'] || S.keys['ArrowRight']) mx += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.sqrt(mx * mx + my * my);
    const nx = p.x + (mx / len) * C.PLAYER_SPEED * dt;
    const ny = p.y + (my / len) * C.PLAYER_SPEED * dt;
    if (!EV.hitsSolid(S, nx, p.y, C.PLAYER_RADIUS)) p.x = nx;
    if (!EV.hitsSolid(S, p.x, ny, C.PLAYER_RADIUS)) p.y = ny;
    p.x = Math.max(30, Math.min(C.WORLD_W - 30, p.x));
    p.y = Math.max(30, Math.min(C.WORLD_H - 30, p.y));
    if (mx !== 0) p.face = mx > 0 ? 1 : -1;
  }

  // Hunger drains all the time, faster at night and while moving.
  const night = EV.isNight(S);
  let drain = night ? C.HUNGER_DRAIN_NIGHT : C.HUNGER_DRAIN_DAY;
  if (p.moving) drain += C.HUNGER_DRAIN_MOVE;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.hp -= C.STARVE_DPS * dt;

  // Cold at night, far from any campfire.
  const fireD = EV.nearestFireDist(S, p.x, p.y);
  if (night && fireD > C.FIRE_LIGHT) p.hp -= C.COLD_DPS * dt;

  // Slow regen when well fed and near fire or shelter.
  const warm = fireD < C.FIRE_LIGHT || EV.nearShelter(S, p.x, p.y);
  if (p.hunger > 70 && warm && p.hp > 0) p.hp = Math.min(100, p.hp + C.REGEN_HPS * dt);

  if (p.hp <= 0) {
    p.hp = 0;
    S.mode = 'over';
    S.overStats = {
      days: EV.dayNumber(S), score: EV.score(S),
      gathered: S.stats.gathered, killed: S.stats.killed, built: S.stats.built,
    };
    EV.soundGameOver();
  }

  // Camera follows the player, clamped to the world.
  S.cam.x = Math.max(0, Math.min(C.WORLD_W - C.VIEW_W, p.x - C.VIEW_W / 2));
  S.cam.y = Math.max(0, Math.min(C.WORLD_H - C.VIEW_H, p.y - C.VIEW_H / 2));
};

// Solid obstacles: trees, rocks and walls block movement.
EV.hitsSolid = function hitsSolid(S, x, y, r) {
  function hit(list, pad) {
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const dx = n.x - x, dy = n.y - y, rr = n.r * 0.55 + r - pad;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    return false;
  }
  if (hit(S.world.trees, 6)) return true;
  if (hit(S.world.rocks, 4)) return true;
  for (let i = 0; i < S.buildings.length; i++) {
    const b = S.buildings[i];
    if (b.type !== 'wall') continue;
    const dx = b.x - x, dy = b.y - y;
    if (dx * dx + dy * dy < (26 + r) * (26 + r)) return true;
  }
  return false;
};

EV.updateWolves = function updateWolves(S, dt) {
  const C = EV.CFG;
  const p = S.player;
  const night = EV.isNight(S);
  if (night && !S.nightAnnounced) {
    S.nightAnnounced = true;
    S.toast = 'Night falls — wolves are hunting!';
    S.toastT = 4;
    EV.soundGrowl();
  }
  if (!night) S.nightAnnounced = false;

  // Spawn pressure: more wolves the longer you survive.
  if (night) {
    S.wolfTimer -= dt;
    const cap = Math.min(2 + EV.dayNumber(S), 6);
    if (S.wolfTimer <= 0 && S.wolves.length < cap) {
      EV.spawnWolf(S);
      S.wolfTimer = 7;
    }
  }
  for (let i = S.wolves.length - 1; i >= 0; i--) {
    const w = S.wolves[i];
    if (w.cool > 0) w.cool -= dt;
    if (w.flash > 0) w.flash -= dt;
    if (!night) continue; // wolves hold their ground by day
    const dx = p.x - w.x, dy = p.y - w.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    // Firelight keeps them at bay: they pace the edge of the light.
    const fireD = EV.nearestFireDist(S, w.x, w.y);
    const inLight = fireD < C.FIRE_LIGHT + 20;
    if (d > 34 && !inLight) {
      const sp = C.WOLF_SPEED * (0.9 + 0.2 * Math.sin(w.phase + S.time));
      const nx = w.x + (dx / d) * sp * dt;
      const ny = w.y + (dy / d) * sp * dt;
      if (!EV.hitsSolid(S, nx, w.y, 14)) w.x = nx;
      if (!EV.hitsSolid(S, w.x, ny, 14)) w.y = ny;
    }
    if (d < 36 && w.cool <= 0 && p.hp > 0) {
      p.hp -= C.WOLF_BITE;
      p.hurtT = 0.5;
      w.cool = C.WOLF_BITE_COOLDOWN;
      EV.soundHurt();
      EV.addPopup(S, p.x, p.y - 34, '-' + C.WOLF_BITE + ' HP', '#ff6b5e');
      if (p.hp <= 0) {
        p.hp = 0;
        S.mode = 'over';
        S.overStats = { days: EV.dayNumber(S), score: EV.score(S), gathered: S.stats.gathered, killed: S.stats.killed, built: S.stats.built };
        EV.soundGameOver();
      }
    }
  }
};

EV.addPopup = function addPopup(S, x, y, text, color) {
  S.popups.push({ x: x, y: y, text: text, color: color || '#ffffff', life: 1.1 });
};

EV.updateFx = function updateFx(S, dt) {
  for (let i = S.popups.length - 1; i >= 0; i--) {
    const pp = S.popups[i];
    pp.y -= 26 * dt;
    pp.life -= dt;
    if (pp.life <= 0) S.popups.splice(i, 1);
  }
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const pt = S.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
    if (pt.life <= 0) S.particles.splice(i, 1);
  }
  if (S.toastT > 0) S.toastT -= dt;
};
