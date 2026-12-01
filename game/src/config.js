// Ember Isle — every tuning number and colour in one place.
export const STEP = 1 / 60;
export const DAY_LENGTH = 120; // seconds per full day
export const DAY_END = 70; // 0..70 daylight
export const DUSK_END = 85; // 70..85 orange dusk
export const NIGHT_END = 115; // 85..115 dark night
// 115..120 dawn, then the clock wraps and the day counter rises.

export const ISLAND_R = 900; // island radius in world pixels
export const SAND_R = 830; // sand ring starts here
export const WATER_R = 900; // beyond this is open water

export const PLAYER_SPEED = 175;
export const PLAYER_R = 14;
export const GATHER_RANGE = 84;
export const GATHER_TIME = 0.6; // seconds of channel per hit
export const NODE_HITS = 3;

export const HUNGER_DRAIN = 0.22; // per second
export const STARVE_DRAIN = 1.2; // health per second at 0 hunger
export const REGEN_FED = 0.8; // health per second while hunger > 55
export const REGEN_FIRE = 1.8; // health per second while fed and by a fire
export const BERRY_FOOD = 30;
export const MEAT_FOOD = 45;
export const MEAT_HEAL = 5;
export const BITE_DAMAGE = 8;
export const BITE_COOLDOWN = 1.2;
export const WOLF_SPEED = 122;
export const WOLF_HITS_TO_FLEE = 3;
export const SWING_TIME = 0.35;
export const SWING_RANGE = 74;
export const FIRE_LIGHT_R = 195; // wolves will not cross this
export const SLEEP_HEAL = 20;
export const SLEEP_HUNGER = 20;
export const WIN_DAY = 6; // dawn of day 6 is rescue

export const COST = {
  fire: { wood: 5, stone: 3 },
  shelter: { wood: 8, stone: 2 },
};
export const CLUB_COST = 3; // wood

export const SCORE = { gather: 5, build: 20, wolf: 30, day: 100 };

// Event bits returned by world.step / player.update / wolves.step.
export const EVENT = {
  NONE: 0,
  GATHER: 1,
  BUILD: 2,
  NIGHT: 4,
  DAY: 8,
  HIT: 16,
  WOLF_DEAD: 32,
  OVER: 64,
  EAT: 128,
  CRAFT: 256,
  SLEEP: 512,
  WIN: 1024,
};

export const NODE_KIND = { PINE: 'pine', PALM: 'palm', ROCK: 'rock', BERRY: 'berry' };
export const BUILD_KIND = { FIRE: 'fire', SHELTER: 'shelter' };

export const COLORS = {
  waterDeep: '#16324a',
  water: '#1e4a66',
  waterLight: '#2a5f7d',
  sand: '#d9c184',
  sandWet: '#c2a86b',
  grass: '#4d8a3f',
  grassDark: '#3f7a34',
  grassLight: '#5d9c4a',
  pine: '#1f5c2e',
  pineLight: '#2a7038',
  palmTrunk: '#7a5a34',
  palmLeaf: '#3f9142',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berryBush: '#2e6b2a',
  berry: '#d43d5c',
  fireStone: '#7d7d84',
  fireWood: '#6b4a26',
  flame: '#ff9d2e',
  flameCore: '#ffd94d',
  shelter: '#a9803e',
  shelterDark: '#7d5f2c',
  playerSkin: '#e8b98a',
  playerShirt: '#c94f38',
  playerPants: '#3a5a7a',
  wolf: '#7a7d84',
  wolfDark: '#56585e',
  wolfEye: '#ffd94d',
  night: '#0a1226',
  dusk: '#e07b39',
  hudBg: 'rgba(12, 20, 14, 0.72)',
  hudText: '#f2ead8',
  barHealth: '#d64541',
  barHunger: '#e8912d',
  barBg: '#2a2f28',
};
