// Crafting for Embervale: gathering nodes, fighting wolves, placing buildings,
// eating and cooking at the campfire. One action per click / E press.
window.EV = window.EV || {};

EV.doAction = function doAction(S) {
  const C = EV.CFG;
  const p = S.player;
  if (S.actionCool > 0 || S.mode !== 'play') return;
  S.actionCool = 0.28;
  p.swingT = 0.28;
  p.swing = 1;

  // Wolves first: a swing in range hits the nearest one.
  const wolf = EV.nearestWolf(S, p.x, p.y, C.ATTACK_RANGE);
  if (wolf) {
    wolf.hp -= 34;
    wolf.flash = 0.25;
    const dx = wolf.x - p.x, dy = wolf.y - p.y, d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    wolf.x += (dx / d) * 26;
    wolf.y += (dy / d) * 26;
    EV.soundHit();
    EV.burst(S, wolf.x, wolf.y, '#ffb347', 8);
    if (wolf.hp <= 0) {
      S.wolves.splice(S.wolves.indexOf(wolf), 1);
      S.stats.killed++;
      EV.addPopup(S, wolf.x, wolf.y - 20, 'Wolf driven off! +25', '#ffd166');
      EV.soundWolfDown();
    }
    return;
  }

  // Otherwise gather the nearest node in range.
  const hit = EV.nearestNode(S, p.x, p.y, C.GATHER_RANGE);
  if (!hit) {
    EV.soundSwing();
    return;
  }
  const n = hit.node;
  n.hp -= 1;
  EV.soundChop(hit.kind);
  EV.burst(S, n.x, n.y - 10, hit.kind === 'tree' ? '#7ed957' : hit.kind === 'rock' ? '#b8b8c8' : '#ff5d8f', 7);
  if (n.hp > 0) {
    EV.addPopup(S, n.x, n.y - n.r - 8, 'Hit! ' + n.hp + ' more', '#ffffff');
    return;
  }
  if (hit.kind === 'tree') {
    p.wood += C.YIELDS.tree.wood;
    S.stats.gathered += C.YIELDS.tree.wood;
    EV.addPopup(S, n.x, n.y - 30, '+' + C.YIELDS.tree.wood + ' Wood', '#a5e075');
    S.world.trees.splice(S.world.trees.indexOf(n), 1);
  } else if (hit.kind === 'rock') {
    p.stone += C.YIELDS.rock.stone;
    S.stats.gathered += C.YIELDS.rock.stone;
    EV.addPopup(S, n.x, n.y - 30, '+' + C.YIELDS.rock.stone + ' Stone', '#cfd2dc');
    S.world.rocks.splice(S.world.rocks.indexOf(n), 1);
  } else {
    p.berry += C.YIELDS.bush.berry;
    S.stats.gathered += C.YIELDS.bush.berry;
    EV.addPopup(S, n.x, n.y - 30, '+' + C.YIELDS.bush.berry + ' Berries', '#ff8fb0');
    S.world.bushes.splice(S.world.bushes.indexOf(n), 1);
  }
  EV.soundPickup();
  EV.checkFirstCampfireHint(S);
};

EV.burst = function burst(S, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    S.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5 + Math.random() * 0.4, color: color, r: 2 + Math.random() * 3 });
  }
};

EV.checkFirstCampfireHint = function checkFirstCampfireHint(S) {
  const p = S.player;
  const hasFire = S.buildings.some(function (b) { return b.type === 'campfire'; });
  if (!hasFire && p.wood >= 5 && p.stone >= 3) {
    S.toast = 'You have enough — press B, then 1, click to build a campfire!';
    S.toastT = 5;
  }
};

EV.canAfford = function canAfford(S, type) {
  const cost = EV.CFG.COSTS[type];
  const p = S.player;
  return p.wood >= (cost.wood || 0) && p.stone >= (cost.stone || 0);
};

EV.tryPlace = function tryPlace(S) {
  const C = EV.CFG;
  const p = S.player;
  const x = S.mouse.wx, y = S.mouse.wy;
  const dx = x - p.x, dy = y - p.y;
  if (dx * dx + dy * dy > 300 * 300) {
    S.toast = 'Too far — build near Ash.';
    S.toastT = 2;
    EV.soundDeny();
    return;
  }
  if (!EV.canAfford(S, S.buildSel)) {
    const cost = C.COSTS[S.buildSel];
    S.toast = 'Not enough: ' + C.BUILD_NAMES[S.buildSel] + ' needs ' + (cost.wood ? cost.wood + ' wood ' : '') + (cost.stone ? cost.stone + ' stone' : '');
    S.toastT = 3;
    EV.soundDeny();
    return;
  }
  // Keep clear of nodes and other buildings.
  const clash = EV.nearestNode(S, x, y, 52) !== null ||
    S.buildings.some(function (b) { const bx = b.x - x, by = b.y - y; return bx * bx + by * by < 56 * 56; });
  if (clash) {
    S.toast = 'No room here — pick a clear spot.';
    S.toastT = 2;
    EV.soundDeny();
    return;
  }
  const cost = C.COSTS[S.buildSel];
  p.wood -= cost.wood || 0;
  p.stone -= cost.stone || 0;
  S.buildings.push({ type: S.buildSel, x: x, y: y, born: S.time });
  S.stats.built++;
  EV.soundBuild();
  EV.burst(S, x, y - 10, '#ffd166', 10);
  EV.addPopup(S, x, y - 34, C.BUILD_NAMES[S.buildSel] + ' built!', '#ffd166');
  if (S.buildSel === 'campfire') {
    S.toast = 'Campfire lit — its light keeps wolves away. Press C near it to cook berries.';
    S.toastT = 5;
  }
};

EV.eatFood = function eatFood(S) {
  const C = EV.CFG;
  const p = S.player;
  if (S.mode !== 'play') return;
  if (p.cooked > 0) {
    p.cooked -= 1;
    p.hunger = Math.min(100, p.hunger + C.EAT_COOKED);
    EV.addPopup(S, p.x, p.y - 34, '+35 Hunger (roast berries)', '#ffb347');
  } else if (p.berry > 0) {
    p.berry -= 1;
    p.hunger = Math.min(100, p.hunger + C.EAT_RAW);
    EV.addPopup(S, p.x, p.y - 34, '+15 Hunger (berries)', '#ff8fb0');
  } else {
    S.toast = 'No food — pick berries from bushes (E).';
    S.toastT = 2.5;
    EV.soundDeny();
    return;
  }
  EV.soundEat();
};

EV.cookFood = function cookFood(S) {
  const p = S.player;
  if (S.mode !== 'play') return;
  const fireD = EV.nearestFireDist(S, p.x, p.y);
  if (fireD > EV.CFG.FIRE_COOK_RANGE) {
    S.toast = 'Stand by a campfire to cook.';
    S.toastT = 2.5;
    EV.soundDeny();
    return;
  }
  if (p.berry <= 0) {
    S.toast = 'No raw berries to cook.';
    S.toastT = 2.5;
    EV.soundDeny();
    return;
  }
  const n = Math.min(p.berry, 5);
  p.berry -= n;
  p.cooked += n;
  S.stats.cooked += n;
  EV.addPopup(S, p.x, p.y - 34, 'Cooked +' + n + ' roast berries!', '#ffb347');
  EV.soundCook();
  EV.burst(S, p.x, p.y - 20, '#ff9d45', 8);
};
