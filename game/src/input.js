// Keyboard and mouse input for Embervale: movement keys, gather/attack, build mode,
// eating and cooking. All listeners attach once; the game reads S.keys / S.mouse.
window.EV = window.EV || {};

EV.initInput = function initInput(S, canvas) {
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1) e.preventDefault();
    if (e.repeat) return;
    S.keys[e.code] = true;
    if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      EV.startGame(S);
      return;
    }
    if (S.mode === 'over' && e.code === 'KeyR') {
      EV.restart(S);
      return;
    }
    if (S.mode !== 'play') return;
    if (e.code === 'KeyE') EV.doAction(S);
    if (e.code === 'KeyF') EV.eatFood(S);
    if (e.code === 'KeyC') EV.cookFood(S);
    if (e.code === 'KeyB' || e.code === 'KeyQ') {
      S.buildMode = !S.buildMode;
      S.toast = S.buildMode ? 'Build mode — 1 campfire, 2 wall, 3 lean-to, click to place' : 'Build mode off';
      S.toastT = 3;
      EV.soundClick();
    }
    if (S.buildMode && e.code === 'Digit1') { S.buildSel = 'campfire'; EV.soundClick(); }
    if (S.buildMode && e.code === 'Digit2') { S.buildSel = 'wall'; EV.soundClick(); }
    if (S.buildMode && e.code === 'Digit3') { S.buildSel = 'shelter'; EV.soundClick(); }
    if (e.code === 'KeyM') {
      S.muted = !S.muted;
      S.toast = S.muted ? 'Sound muted (M)' : 'Sound on (M)';
      S.toastT = 2;
    }
  });
  window.addEventListener('keyup', function (e) {
    S.keys[e.code] = false;
  });
  canvas.addEventListener('mousemove', function (e) {
    const r = canvas.getBoundingClientRect();
    S.mouse.x = (e.clientX - r.left) * (EV.CFG.VIEW_W / r.width);
    S.mouse.y = (e.clientY - r.top) * (EV.CFG.VIEW_H / r.height);
    S.mouse.wx = S.mouse.x + S.cam.x;
    S.mouse.wy = S.mouse.y + S.cam.y;
  });
  canvas.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    if (S.mode === 'title') { EV.startGame(S); return; }
    if (S.mode === 'over') { EV.restart(S); return; }
    if (S.mode !== 'play') return;
    EV.initAudio();
    if (S.buildMode) EV.tryPlace(S);
    else EV.doAction(S);
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
};

EV.startGame = function startGame(S) {
  S.mode = 'play';
  EV.initAudio();
  EV.soundMorning();
  S.toast = 'Gather wood and stone — build a campfire before night!';
  S.toastT = 5;
};

EV.restart = function restart(S) {
  const fresh = EV.newGame(S.seed);
  const keepMuted = S.muted;
  for (const k in fresh) S[k] = fresh[k];
  S.muted = keepMuted;
  S.mode = 'play';
  S.toast = 'A new dawn in Embervale — survive!';
  S.toastT = 4;
};
