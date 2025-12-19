
import { ResourceType, BuildingType } from './types';

export const WORLD_SIZE = 4000;
export const CAMERA_SPEED = 15;
export const MAX_RESOURCES = 1200; 
export const MAX_ANIMALS = 70;
export const INITIAL_HUMANS = 12;

export const GATHER_SPEED = 1.0;
export const BUILD_SPEED = 2.0;
export const REPRODUCTION_RATE = 0.0003; 
export const HUNGER_RATE = 0.04;

export const BUILDING_COSTS = {
  [BuildingType.HOUSE]: { wood: 15, stone: 10 },
  [BuildingType.FORT]: { wood: 50, stone: 40 },
  [BuildingType.CASTLE]: { wood: 80, stone: 200 },
};

export const EXPANSION_COST = { wood: 400, stone: 200 };
export const EXPANSION_RADIUS_INC = 150;

export const SEASON_COLORS = {
  SPRING: '#34d399', 
  SUMMER: '#10b981', 
  AUTUMN: '#f59e0b', 
  WINTER: '#e2e8f0', 
};

export const KINGDOM_COLORS = [
  '#f87171', // red
  '#60a5fa', // blue
  '#c084fc', // purple
  '#fbbf24', // yellow
];

export const KINGDOM_NAMES = [
  'Aethelgard',
  'Ironreach',
  'Sylvanna',
  'Dornhold',
];

export const ARMY_EMOJIS = [
  '🧝🏽‍♀️', '🧝🏾', '🧝🏾‍♂️', '🧝🏾‍♀️', '🧝🏿', '🧝🏼', '🧝🏼‍♂️', '🧝🏼‍♀️', '🧝🏽‍♂️', '🧝🏽', '🧝🏿‍♂️'
];
