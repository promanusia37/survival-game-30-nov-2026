// World generation for Embervale: trees, rocks, berry bushes, clearings and decor.
// Everything is placed from the seeded RNG so one seed always builds the same vale.
window.EV = window.EV || {};

EV.generateWorld = function generateWorld(seed) {
  const C = EV.CFG;
  const rng = EV.makeRng(seed);
  const world = { trees: [], rocks: [], bushes: [], tufts: [], flowers: [], ponds: [] };
  const spawn = { x: C.WORLD_W / 2, y: C.WORLD_H / 2 };

  function farFromSpawn(x, y, d) {
    const dx = x - spawn.x, dy = y - spawn.y;
    return dx * dx + dy * dy > d * d;
  }
  function scatter(list, count, minGap, make) {
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = EV.randRange(rng, 70, C.WORLD_W - 70);
      const y = EV.randRange(rng, 70, C.WORLD_H - 70);
      if (!farFromSpawn(x, y, 170)) continue;
      let ok = true;
      for (let i = 0; i < list.length; i++) {
        const dx = list[i].x - x, dy = list[i].y - y;
        if (dx * dx + dy * dy < minGap * minGap) { ok = false; break; }
      }
      if (!ok) continue;
      list.push(make(x, y));
      placed++;
    }
  }

  scatter(world.trees, 78, 62, function (x, y) {
    return { x: x, y: y, hp: C.YIELDS.tree.hits, maxHp: C.YIELDS.tree.hits, r: 22, kind: EV.pick(rng, ['pine', 'pine', 'oak']), sway: rng() * 6.28 };
  });
  scatter(world.rocks, 36, 70, function (x, y) {
    return { x: x, y: y, hp: C.YIELDS.rock.hits, maxHp: C.YIELDS.rock.hits, r: 20, shade: EV.randRange(rng, 0.8, 1.15) };
  });
  scatter(world.bushes, 32, 66, function (x, y) {
    return { x: x, y: y, hp: C.YIELDS.bush.hits, maxHp: C.YIELDS.bush.hits, r: 18, berries: EV.randInt(rng, 4, 8) };
  });
  for (let i = 0; i < 260; i++) {
    world.tufts.push({ x: EV.randRange(rng, 30, C.WORLD_W - 30), y: EV.randRange(rng, 30, C.WORLD_H - 30), s: EV.randRange(rng, 0.7, 1.4) });
  }
  for (let i = 0; i < 46; i++) {
    world.flowers.push({ x: EV.randRange(rng, 30, C.WORLD_W - 30), y: EV.randRange(rng, 30, C.WORLD_H - 30), c: EV.pick(rng, ['#e86a8a', '#f2c14e', '#c9a7eb', '#ffffff']) });
  }
  for (let i = 0; i < 3; i++) {
    world.ponds.push({ x: EV.randRange(rng, 300, C.WORLD_W - 300), y: EV.randRange(rng, 300, C.WORLD_H - 300), rx: EV.randRange(rng, 90, 150), ry: EV.randRange(rng, 60, 95) });
  }
  world.spawn = spawn;
  return world;
};

// Nearest gatherable node of any kind within range of a point, or null.
EV.nearestNode = function nearestNode(S, x, y, range) {
  let best = null, bestD = range * range;
  function scan(list, kind) {
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const dx = n.x - x, dy = n.y - y, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = { node: n, kind: kind }; }
    }
  }
  scan(S.world.trees, 'tree');
  scan(S.world.rocks, 'rock');
  scan(S.world.bushes, 'bush');
  return best;
};

// Nearest wolf within range of a point, or null.
EV.nearestWolf = function nearestWolf(S, x, y, range) {
  let best = null, bestD = range * range;
  for (let i = 0; i < S.wolves.length; i++) {
    const w = S.wolves[i];
    const dx = w.x - x, dy = w.y - y, d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = w; }
  }
  return best;
};

// Distance from a point to the nearest campfire, or Infinity.
EV.nearestFireDist = function nearestFireDist(S, x, y) {
  let best = Infinity;
  for (let i = 0; i < S.buildings.length; i++) {
    const b = S.buildings[i];
    if (b.type !== 'campfire') continue;
    const dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < best) best = d;
  }
  return best;
};

// Is a point near a shelter (healing spot)?
EV.nearShelter = function nearShelter(S, x, y) {
  for (let i = 0; i < S.buildings.length; i++) {
    const b = S.buildings[i];
    if (b.type !== 'shelter') continue;
    const dx = b.x - x, dy = b.y - y;
    if (dx * dx + dy * dy < EV.CFG.SHELTER_HEAL_RANGE * EV.CFG.SHELTER_HEAL_RANGE) return true;
  }
  return false;
};
