// Embervale: Survive the Wilds — tuning constants (one clear job: all numbers live here).
window.EV = window.EV || {};
EV.CFG = {
  VIEW_W: 1280,
  VIEW_H: 720,
  WORLD_W: 2400,
  WORLD_H: 1800,
  TILE: 48,
  DAY_LEN: 90,      // seconds of daylight per cycle
  NIGHT_LEN: 60,    // seconds of night per cycle
  PLAYER_SPEED: 235,
  PLAYER_RADIUS: 18,
  GATHER_RANGE: 86,
  ATTACK_RANGE: 104,
  WOLF_SPEED: 128,
  WOLF_HP: 50,
  WOLF_BITE: 12,
  WOLF_BITE_COOLDOWN: 1.2,
  FIRE_LIGHT: 175,  // campfire light radius at night
  FIRE_COOK_RANGE: 135,
  SHELTER_HEAL_RANGE: 120,
  HUNGER_DRAIN_DAY: 0.22,
  HUNGER_DRAIN_NIGHT: 0.42,
  HUNGER_DRAIN_MOVE: 0.12,
  STARVE_DPS: 2,
  COLD_DPS: 1,
  REGEN_HPS: 1.6,
  COSTS: {
    campfire: { wood: 5, stone: 3 },
    wall: { wood: 4 },
    shelter: { wood: 8, stone: 4 },
  },
  BUILD_NAMES: { campfire: 'Campfire', wall: 'Wood Wall', shelter: 'Lean-to' },
  YIELDS: { tree: { wood: 3, hits: 3 }, rock: { stone: 2, hits: 3 }, bush: { berry: 2, hits: 2 } },
  EAT_RAW: 15,
  EAT_COOKED: 35,
};
