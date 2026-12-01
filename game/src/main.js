// Embervale: Survive the Wilds — main loop, state machine and boot.
// Loads after config/rng/world/player/input/craft/render/sound/shots.
window.EV = window.EV || {};

(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const shot = params.get('shot');

  const S = EV.newGame(seed);
  EV._S = S; // sound helpers read S.muted through this
  EV.initInput(S, canvas);
  window.__game = {
    state: S,
    get frozen() { return S.frozen; },
    get mode() { return S.mode; },
    get wolves() { return S.wolves.length; },
    get day() { return EV.dayNumber(S); },
    get night() { return EV.isNight(S); },
    inventory: function () { const p = S.player; return { wood: p.wood, stone: p.stone, berry: p.berry, cooked: p.cooked }; },
    player: function () { const p = S.player; return { x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), hunger: Math.round(p.hunger) }; },
    buildings: function () { return S.buildings.map(function (b) { return b.type; }); },
  };

  if (shot) {
    EV.stageShot(S, shot);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (S.mode === 'play' && !S.frozen) {
      S.time += dt;
      EV.updatePlayer(S, dt);
      EV.updateWolves(S, dt);
      EV.updateFx(S, dt);
      // Morning jingle on each new day.
      const day = EV.dayNumber(S);
      if (S._lastDay !== day) {
        if (S._lastDay !== undefined && !EV.isNight(S)) EV.soundMorning();
        S._lastDay = day;
      }
      // Campfire crackle now and then while near a fire.
      if (EV.nearestFireDist(S, S.player.x, S.player.y) < EV.CFG.FIRE_LIGHT && Math.random() < dt * 0.7) {
        EV._noise(0.12, 0.08, 2600);
      }
    } else if (S.mode === 'title') {
      S.time += dt; // keep the title sun blinking
    }
    EV.draw(S, ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
