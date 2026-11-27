// Gobble Run — configuration: canvas, palette, tuning, stage definitions.
// One clear job: every number the game balances on lives here, so tuning
// never means hunting through the other files.

export const VIEW = { width: 960, height: 540, groundY: 470 };

export const PALETTE = {
  skyDawn: ['#ffd9a0', '#ffb36b', '#ff8f5e'],
  skyBarn: ['#e8c98f', '#d9a55e', '#b97e3f'],
  skyKitchen: ['#f7d9a8', '#f2b879', '#e08a4e'],
  groundFarm: '#8a5a2e',
  groundBarn: '#6e4522',
  groundKitchen: '#9c6b3f',
  hay: '#e8c25a',
  hayDark: '#c9a13b',
  barnRed: '#a03d2d',
  barnDark: '#7c2c1e',
  ovenGlow: '#ff7a1a',
  knifeSteel: '#d7dee8',
  cream: '#fff6e3',
  ink: '#2b1a0e',
  red: '#c0392b',
  gold: '#f5b301',
  leafGreen: '#5d7a2e',
};

export const TUNING = {
  gravity: 2100,
  jumpVelocity: -760,
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
  baseSpeed: 210, // px/s, turkey's cruise speed
  maxSpeed: 320,
  dashMultiplier: 1.8,
  dashDrain: 65, // stamina per second while dashing
  dashRegen: 26, // stamina per second otherwise
  lives: 3,
  invulnTime: 2.0,
  cornScore: 100,
  featherScore: 500,
  stageBonus: 1000,
  meterPerPx: 0.02, // score meters per pixel travelled
};

// Three stages of rising danger, farmyard -> barn -> kitchen.
// lengthPx is how far the turkey must run to clear the stage.
export const STAGES = [
  {
    id: 0,
    name: 'FARMYARD',
    sub: 'Thanksgiving morning — run, Pip, run!',
    lengthPx: 5200,
    palette: 'skyDawn',
    ground: 'groundFarm',
    hazards: ['fence', 'dog', 'puddle'],
    hideSpots: ['haystack', 'bush'],
    farmerAggression: 0.55,
    spawnGap: [520, 780],
  },
  {
    id: 1,
    name: 'THE BARN',
    sub: 'Hay bales fall. The farmer is searching.',
    lengthPx: 6200,
    palette: 'skyBarn',
    ground: 'groundBarn',
    hazards: ['bale', 'lantern', 'fence'],
    hideSpots: ['haystack'],
    farmerAggression: 0.8,
    spawnGap: [460, 700],
  },
  {
    id: 2,
    name: 'THE KITCHEN',
    sub: 'The oven glows. The knife is out. Almost free!',
    lengthPx: 6800,
    palette: 'skyKitchen',
    ground: 'groundKitchen',
    hazards: ['oven', 'knife', 'pot', 'fence'],
    hideSpots: ['cupboard'],
    farmerAggression: 1.0,
    spawnGap: [420, 640],
  },
];

export const FARMER = {
  patrolSpeed: 120,
  chaseSpeed: 300,
  searchSpeed: 150,
  spotRange: 340,
  catchRange: 34,
  chaseTime: 6.0,
  searchTime: 4.0,
};

export const DOG = { speed: 260, height: 34 };
