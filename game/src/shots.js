// Staged screenshot scenes for Embervale: ?shot=cover|gather|night|build&seed=7
// builds a fixed, deterministic scene, steps the sim a few frames, then freezes it.
// The live game never uses this path — it only runs when ?shot= is in the URL.
window.EV = window.EV || {};

EV.stageShot = function stageShot(S, name) {
  const C = EV.CFG;
  const p = S.player;
  S.mode = 'play';
  // A lived-in inventory so the hotbar reads in every shot.
  p.wood = 14; p.stone = 9; p.berry = 6; p.cooked = 2;

  function putFireNear(x, y) {
    S.buildings.push({ type: 'campfire', x: x, y: y, born: S.time });
    return { x: x, y: y };
  }
  function ensureTreesNear(x, y, n) {
    let added = 0;
    for (let i = 0; i < S.world.trees.length && added < n; i++) {
      const t = S.world.trees[i];
      const dx = t.x - x, dy = t.y - y;
      if (dx * dx + dy * dy < 320 * 320) added++;
    }
    for (let k = 0; added < n; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.5;
      S.world.trees.push({ x: x + Math.cos(a) * 220, y: y + Math.sin(a) * 190, hp: 3, maxHp: 3, r: 22, kind: k % 2 ? 'pine' : 'oak', sway: k });
      added++;
    }
  }

  if (name === 'cover') {
    S.time = 25; // mid-morning
    p.x = C.WORLD_W / 2; p.y = C.WORLD_H / 2;
    putFireNear(p.x + 110, p.y + 30);
    ensureTreesNear(p.x, p.y, 4);
    S.wolves.push({ x: p.x + 340, y: p.y - 150, hp: C.WOLF_HP, cool: 0, biteT: 0, phase: 1.2, flash: 0 });
    S.toast = 'Gather wood and stone — build a campfire before night!';
    S.toastT = 5;
  } else if (name === 'gather') {
    S.time = 40;
    // Stand Ash beside a tree and leave it one hit from falling.
    let tree = null;
    for (let i = 0; i < S.world.trees.length; i++) {
      const t = S.world.trees[i];
      const dx = t.x - p.x, dy = t.y - p.y;
      if (dx * dx + dy * dy < 500 * 500) { tree = t; break; }
    }
    if (!tree) { tree = { x: p.x + 120, y: p.y - 60, hp: 3, maxHp: 3, r: 22, kind: 'oak', sway: 0 }; S.world.trees.push(tree); }
    tree.hp = 1;
    p.x = tree.x - 52; p.y = tree.y + 26;
    p.face = 1; p.swingT = 0.2;
    EV.addPopup(S, tree.x, tree.y - 34, '+3 Wood', '#a5e075');
    EV.burst(S, tree.x, tree.y - 10, '#7ed957', 8);
    S.toast = '';
    S.toastT = 0;
  } else if (name === 'night') {
    S.time = C.DAY_LEN + 15; // 15 seconds into the night
    p.x = C.WORLD_W / 2; p.y = C.WORLD_H / 2;
    putFireNear(p.x + 90, p.y + 50);
    ensureTreesNear(p.x, p.y, 3);
    S.wolves.push({ x: p.x - 260, y: p.y - 120, hp: C.WOLF_HP, cool: 0, biteT: 0, phase: 0.4, flash: 0 });
    S.wolves.push({ x: p.x + 300, y: p.y + 140, hp: C.WOLF_HP, cool: 0, biteT: 0, phase: 2.1, flash: 0 });
    S.toast = 'Night falls — wolves are hunting!';
    S.toastT = 5;
  } else if (name === 'build') {
    S.time = 30;
    p.x = C.WORLD_W / 2; p.y = C.WORLD_H / 2;
    putFireNear(p.x - 130, p.y + 90);
    S.buildings.push({ type: 'wall', x: p.x + 40, y: p.y - 90, born: S.time });
    S.buildings.push({ type: 'wall', x: p.x + 92, y: p.y - 90, born: S.time });
    S.buildings.push({ type: 'wall', x: p.x + 144, y: p.y - 90, born: S.time });
    S.buildings.push({ type: 'shelter', x: p.x + 190, y: p.y + 60, born: S.time });
    p.wood = 22; p.stone = 11;
    S.buildMode = true;
    S.buildSel = 'wall';
    // Ghost preview for the next wall, at the end of the row.
    S.mouse.wx = p.x + 196; S.mouse.wy = p.y - 90;
    S.mouse.x = S.mouse.wx - S.cam.x; S.mouse.y = S.mouse.wy - S.cam.y;
    S.toast = '';
    S.toastT = 0;
  }

  // Settle particles and popups with fixed steps, then freeze the frame.
  for (let i = 0; i < 24; i++) EV.updateFx(S, 1 / 60);
  S.cam.x = Math.max(0, Math.min(C.WORLD_W - C.VIEW_W, p.x - C.VIEW_W / 2));
  S.cam.y = Math.max(0, Math.min(C.WORLD_H - C.VIEW_H, p.y - C.VIEW_H / 2));
  S.frozen = true;
};
