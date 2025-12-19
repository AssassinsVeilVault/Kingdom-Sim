
export enum EntityType {
  HUMAN = 'HUMAN',
  ANIMAL = 'ANIMAL',
  RESOURCE = 'RESOURCE',
  BUILDING = 'BUILDING',
}

export enum ResourceType {
  TREE = 'TREE',
  ROCK = 'ROCK',
}

export enum AnimalType {
  BOAR = '🐗',
  PIG = '🐷',
  TIGER = '🐯',
  FOX = '🦊',
  COW = '🐮',
  LION = '🦁',
  WOLF = '🐺',
}

export enum BuildingType {
  HOUSE = 'HOUSE',
  FORT = 'FORT',
  CASTLE = 'CASTLE',
}

export enum Season {
  SPRING = 'SPRING',
  SUMMER = 'SUMMER',
  AUTUMN = 'AUTUMN',
  WINTER = 'WINTER',
}

export interface Inventory {
  wood: number;
  stone: number;
  meat: number;
  hides: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  type: EntityType;
  pos: Vector2D;
  targetPos?: Vector2D;
  health: number;
  maxHealth: number;
}

export interface Human extends Entity {
  type: EntityType.HUMAN;
  kingdomId: string;
  age: number;
  hunger: number;
  inventory: Inventory;
  isArmy: boolean;
  armyEmoji?: string;
  task: 'idle' | 'gathering' | 'building' | 'eating' | 'combat' | 'reproducing' | 'delivering';
  targetId?: string;
  targetKingdomId?: string;
  armor: number;
  role: 'worker' | 'soldier' | 'builder' | 'courier';
}

export interface Animal extends Entity {
  type: EntityType.ANIMAL;
  animalType: AnimalType;
  isAggressive: boolean;
  behavior: 'roam' | 'hunt' | 'flee';
}

export interface Resource extends Entity {
  type: EntityType.RESOURCE;
  resourceType: ResourceType;
  amount: number;
}

export interface Building extends Entity {
  type: EntityType.BUILDING;
  buildingType: BuildingType;
  kingdomId: string;
  progress: number;
  isComplete: boolean;
}

export interface Kingdom {
  id: string;
  name: string;
  color: string;
  resources: Inventory;
  population: number;
  isAtWarWith: string[];
  allies: string[];
  territoryCenter: Vector2D;
  territoryRadius: number;
}

export interface FloatingText {
  id: string;
  text: string;
  pos: Vector2D;
  color: string;
  life: number;
}
