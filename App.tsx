
import React, { useState, useEffect, useRef } from 'react';
import { 
  EntityType, 
  ResourceType, 
  AnimalType, 
  BuildingType, 
  Season, 
  Human, 
  Animal, 
  Resource, 
  Building, 
  Kingdom, 
  FloatingText,
  Vector2D
} from './types';
import { 
  WORLD_SIZE, 
  MAX_RESOURCES, 
  MAX_ANIMALS, 
  INITIAL_HUMANS, 
  GATHER_SPEED, 
  BUILD_SPEED, 
  REPRODUCTION_RATE, 
  HUNGER_RATE, 
  BUILDING_COSTS,
  EXPANSION_COST,
  EXPANSION_RADIUS_INC,
  SEASON_COLORS,
  KINGDOM_COLORS,
  KINGDOM_NAMES,
  ARMY_EMOJIS
} from './constants';

const CHAT_MESSAGES = ["Working hard!", "For the King!", "Build faster!", "Need more stones.", "I serve the realm.", "Nice weather for building.", "Expand our borders!"];

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [entities, setEntities] = useState<(Human | Animal | Resource | Building)[]>([]);
  const [kingdoms, setKingdoms] = useState<Kingdom[]>([]);
  const [season, setSeason] = useState<Season>(Season.SPRING);
  const [gameTime, setGameTime] = useState(0);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [camera, setCamera] = useState<Vector2D>({ x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 });
  const [zoom, setZoom] = useState(0.8);

  const stateRef = useRef({ entities, kingdoms, season, floatingTexts, camera });
  useEffect(() => {
    stateRef.current = { entities, kingdoms, season, floatingTexts, camera };
  }, [entities, kingdoms, season, floatingTexts, camera]);

  useEffect(() => {
    const centers = [
      { x: 1000, y: 1000 },
      { x: 3000, y: 1000 },
      { x: 1000, y: 3000 },
      { x: 3000, y: 3000 },
    ];

    const initialKingdoms: Kingdom[] = KINGDOM_NAMES.map((name, i) => ({
      id: `k-${i}`,
      name,
      color: KINGDOM_COLORS[i],
      resources: { wood: 500, stone: 300, meat: 200, hides: 100 },
      population: i === 0 ? INITIAL_HUMANS : 0,
      isAtWarWith: [],
      allies: [],
      territoryCenter: centers[i],
      territoryRadius: 400
    }));

    const initialEntities: (Human | Animal | Resource | Building)[] = [];
    for (let i = 0; i < INITIAL_HUMANS; i++) {
      spawnHumanAt(initialEntities, 'k-0', { 
        x: centers[0].x + Math.random() * 200 - 100, 
        y: centers[0].y + Math.random() * 200 - 100 
      });
    }

    for (let i = 0; i < MAX_RESOURCES; i++) spawnResource(initialEntities);
    for (let i = 0; i < MAX_ANIMALS; i++) spawnAnimal(initialEntities);

    setKingdoms(initialKingdoms);
    setEntities(initialEntities);
  }, []);

  const spawnHumanAt = (arr: any[], kingdomId: string, pos: Vector2D, specificRole?: 'courier') => {
    const isArmy = !specificRole && Math.random() < 0.25;
    const roleDice = Math.random();
    let role: 'worker' | 'soldier' | 'builder' | 'courier' = 'worker';
    if (specificRole) role = 'courier';
    else if (isArmy) role = 'soldier';
    else if (roleDice < 0.25) role = 'builder';

    arr.push({
      id: `h-${Math.random()}`,
      type: EntityType.HUMAN,
      pos: { ...pos },
      health: 100,
      maxHealth: 100,
      kingdomId,
      age: 18 + Math.random() * 20,
      hunger: 100,
      inventory: { wood: 0, stone: 0, meat: 0, hides: 0 },
      isArmy,
      armyEmoji: (isArmy || role === 'courier') ? ARMY_EMOJIS[Math.floor(Math.random() * ARMY_EMOJIS.length)] : undefined,
      task: 'idle',
      armor: 0,
      role
    });
  };

  const spawnResource = (arr: any[]) => {
    const isTree = Math.random() > 0.3;
    arr.push({
      id: `r-${Math.random()}`,
      type: EntityType.RESOURCE,
      pos: { x: Math.random() * WORLD_SIZE, y: Math.random() * WORLD_SIZE },
      health: 50,
      maxHealth: 50,
      resourceType: isTree ? ResourceType.TREE : ResourceType.ROCK,
      amount: 10 + Math.random() * 20
    });
  };

  const spawnAnimal = (arr: any[]) => {
    const types = Object.values(AnimalType);
    const type = types[Math.floor(Math.random() * types.length)] as AnimalType;
    const isAggressive = [AnimalType.LION, AnimalType.TIGER, AnimalType.WOLF].includes(type);
    arr.push({
      id: `a-${Math.random()}`,
      type: EntityType.ANIMAL,
      pos: { x: Math.random() * WORLD_SIZE, y: Math.random() * WORLD_SIZE },
      health: 40,
      maxHealth: 40,
      animalType: type,
      isAggressive,
      behavior: 'roam'
    });
  };

  const adjustPopulation = (kingdomId: string, amount: number) => {
    setEntities(prev => {
      const next = [...prev];
      if (amount > 0) {
        const targetKingdom = stateRef.current.kingdoms.find(k => k.id === kingdomId);
        if (targetKingdom) {
          spawnHumanAt(next, kingdomId, {
            x: targetKingdom.territoryCenter.x + (Math.random() * 100 - 50),
            y: targetKingdom.territoryCenter.y + (Math.random() * 100 - 50)
          });
        }
      } else {
        const index = next.findIndex(e => e.type === EntityType.HUMAN && (e as Human).kingdomId === kingdomId);
        if (index !== -1) next.splice(index, 1);
      }
      return next;
    });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const { entities: currentEntities, kingdoms: currentKingdoms, floatingTexts: currentFloats } = stateRef.current;
      const nextEntities = [...currentEntities];
      const nextFloats = currentFloats.map(f => ({ ...f, life: f.life - 1 })).filter(f => f.life > 0);
      const nextKingdoms = currentKingdoms.map(k => ({ ...k }));

      nextKingdoms.forEach(kd => {
        const pop = nextEntities.filter(e => e.type === EntityType.HUMAN && (e as Human).kingdomId === kd.id);
        
        // Expansion Logic with Overlap Prevention
        if (kd.resources.wood >= EXPANSION_COST.wood && kd.resources.stone >= EXPANSION_COST.stone) {
          const wouldOverlap = nextKingdoms.some(other => {
            if (other.id === kd.id) return false;
            const d = dist(kd.territoryCenter, other.territoryCenter);
            return d < (kd.territoryRadius + EXPANSION_RADIUS_INC + other.territoryRadius + 50);
          });

          if (!wouldOverlap) {
            kd.resources.wood -= EXPANSION_COST.wood;
            kd.resources.stone -= EXPANSION_COST.stone;
            kd.territoryRadius += EXPANSION_RADIUS_INC;
            nextFloats.push({ id: Math.random().toString(), text: `${kd.name} EXPANDED!`, pos: { ...kd.territoryCenter }, color: 'lime', life: 40 });
          }
        }

        // War & Diplomacy & Courier Checks
        if (gameTime % 200 === 0 && pop.length > 5) {
          const otherKds = nextKingdoms.filter(o => o.id !== kd.id && nextEntities.some(e => e.type === EntityType.HUMAN && (e as Human).kingdomId === o.id));
          if (otherKds.length > 0) {
            const target = otherKds[Math.floor(Math.random() * otherKds.length)];
            
            if (Math.random() < 0.05 && !kd.isAtWarWith.includes(target.id) && !kd.allies.includes(target.id)) {
               kd.isAtWarWith.push(target.id);
               target.isAtWarWith.push(kd.id);
               nextFloats.push({ id: Math.random().toString(), text: `⚠️ ${kd.name} DECLARES WAR ON ${target.name}!`, pos: { x: WORLD_SIZE/2, y: WORLD_SIZE/2 }, color: 'red', life: 100 });
            } else if (Math.random() < 0.1 && !kd.allies.includes(target.id) && !kd.isAtWarWith.includes(target.id)) {
               const hasCourier = nextEntities.some(e => e.type === EntityType.HUMAN && (e as Human).role === 'courier' && (e as Human).kingdomId === kd.id && (e as Human).targetKingdomId === target.id);
               if (!hasCourier) {
                 spawnHumanAt(nextEntities, kd.id, kd.territoryCenter, 'courier');
                 const courier = nextEntities[nextEntities.length - 1] as Human;
                 courier.targetKingdomId = target.id;
                 courier.task = 'delivering';
               }
            }
          }
        }

        // Construction placement
        if (pop.length > 0) {
          const existingBuildings = nextEntities.filter(e => e.type === EntityType.BUILDING && (e as Building).kingdomId === kd.id);
          const incomplete = existingBuildings.find(b => !(b as Building).isComplete);
          if (!incomplete) {
            if (kd.resources.stone >= BUILDING_COSTS[BuildingType.CASTLE].stone && kd.resources.wood >= BUILDING_COSTS[BuildingType.CASTLE].wood) {
              const castleCount = existingBuildings.filter(b => (b as Building).buildingType === BuildingType.CASTLE).length;
              if (castleCount === 0) placeBuilding(kd, BuildingType.CASTLE, nextEntities);
              else placeBuilding(kd, BuildingType.HOUSE, nextEntities);
            } else if (kd.resources.wood >= BUILDING_COSTS[BuildingType.HOUSE].wood && kd.resources.stone >= BUILDING_COSTS[BuildingType.HOUSE].stone) {
              placeBuilding(kd, BuildingType.HOUSE, nextEntities);
            }
          }
        }
      });

      nextEntities.forEach((entity) => {
        if (entity.type === EntityType.HUMAN) {
          updateHuman(entity as Human, nextEntities, nextKingdoms, nextFloats);
        } else if (entity.type === EntityType.ANIMAL) {
          updateAnimal(entity as Animal, nextEntities, nextFloats);
        } else if (entity.type === EntityType.BUILDING) {
          const b = entity as Building;
          if (b.progress >= 100 && !b.isComplete) b.isComplete = true;
        }
      });

      // Conquest Check
      nextKingdoms.forEach(kd => {
        kd.isAtWarWith.forEach(enemyId => {
          const enemyPop = nextEntities.filter(e => e.type === EntityType.HUMAN && (e as Human).kingdomId === enemyId).length;
          if (enemyPop === 0) {
            const enemyKd = nextKingdoms.find(k => k.id === enemyId);
            if (enemyKd) {
              // CHANGE COLOR AND NAME ON CONQUEST
              enemyKd.color = kd.color;
              enemyKd.name = `${kd.name} Province`;
              
              kd.territoryRadius += enemyKd.territoryRadius * 0.4;
              kd.isAtWarWith = kd.isAtWarWith.filter(id => id !== enemyId);
              kd.resources.wood += enemyKd.resources.wood;
              kd.resources.stone += enemyKd.resources.stone;
              enemyKd.resources.wood = 0;
              enemyKd.resources.stone = 0;
              enemyKd.isAtWarWith = [];
              enemyKd.allies = [...kd.allies];
              
              nextFloats.push({ id: Math.random().toString(), text: `${kd.name} CONQUERED ${enemyKd.name}!`, pos: { ...enemyKd.territoryCenter }, color: 'gold', life: 80 });
            }
          }
        });
      });

      if (nextEntities.filter(e => e.type === EntityType.RESOURCE).length < MAX_RESOURCES) spawnResource(nextEntities);
      if (nextEntities.filter(e => e.type === EntityType.ANIMAL).length < MAX_ANIMALS) spawnAnimal(nextEntities);

      setGameTime(prev => prev + 1);
      setEntities(nextEntities.filter(e => e.health > 0));
      setKingdoms(nextKingdoms);
      setFloatingTexts(nextFloats);
    }, 100);

    return () => clearInterval(interval);
  }, [gameTime]);

  const placeBuilding = (kd: Kingdom, type: BuildingType, all: any[]) => {
    kd.resources.wood -= BUILDING_COSTS[type].wood;
    kd.resources.stone -= BUILDING_COSTS[type].stone;
    
    let buildPos = { x: 0, y: 0 };
    let attempts = 0;
    let found = false;

    while (attempts < 50 && !found) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * (kd.territoryRadius - 100);
      buildPos = {
        x: kd.territoryCenter.x + Math.cos(angle) * r,
        y: kd.territoryCenter.y + Math.sin(angle) * r,
      };

      const overlaps = all.some(e => e.type === EntityType.BUILDING && dist(e.pos, buildPos) < 140);
      if (!overlaps) found = true;
      attempts++;
    }

    all.push({
      id: `b-${Math.random()}`,
      type: EntityType.BUILDING,
      pos: buildPos,
      health: type === BuildingType.CASTLE ? 500 : 100,
      maxHealth: type === BuildingType.CASTLE ? 500 : 100,
      buildingType: type,
      kingdomId: kd.id,
      progress: 0,
      isComplete: false
    });
  };

  const updateHuman = (h: Human, all: any[], kds: Kingdom[], floats: FloatingText[]) => {
    h.hunger -= HUNGER_RATE;
    if (h.hunger <= 0) h.health -= 1;
    if (h.health <= 0) return;

    const kd = kds.find(k => k.id === h.kingdomId);

    if (h.task === 'idle') {
      if (h.hunger < 35) h.task = 'eating';
      else if (h.role === 'courier') h.task = 'delivering';
      else if (h.role === 'soldier') {
        if (kd && kd.isAtWarWith.length > 0) {
          const enemyId = kd.isAtWarWith[0];
          const enemyKd = kds.find(k => k.id === enemyId);
          if (enemyKd) {
            h.task = 'combat';
            h.targetKingdomId = enemyId;
          }
        } else {
          const beast = findNearest(h.pos, all, (e) => e.type === EntityType.ANIMAL && (e as Animal).isAggressive && dist(h.pos, e.pos) < 300);
          if (beast) { h.task = 'combat'; h.targetId = beast.id; }
          else roamInTerritory(h, kd);
        }
      } else if (h.role === 'builder') {
        const site = all.find(e => e.type === EntityType.BUILDING && (e as Building).kingdomId === h.kingdomId && !(e as Building).isComplete);
        if (site) { h.task = 'building'; h.targetId = site.id; }
        else roamInTerritory(h, kd);
      } else {
        if (Math.random() < 0.2) h.task = 'gathering';
        else if (Math.random() < REPRODUCTION_RATE) h.task = 'reproducing';
        else roamInTerritory(h, kd);
      }
    }

    if (h.task === 'delivering') {
      const targetKd = kds.find(k => k.id === h.targetKingdomId);
      if (targetKd) {
        if (dist(h.pos, targetKd.territoryCenter) < 120) {
           if (!kd?.allies.includes(targetKd.id)) {
             kd?.allies.push(targetKd.id);
             targetKd.allies.push(kd!.id);
             floats.push({ id: Math.random().toString(), text: `🕊️ Alliance: ${kd?.name} & ${targetKd.name}`, pos: { ...h.pos }, color: 'cyan', life: 60 });
           }
           h.role = 'worker'; h.task = 'idle';
        } else h.targetPos = targetKd.territoryCenter;
      } else { h.task = 'idle'; h.role = 'worker'; }
    }

    if (h.task === 'gathering') {
      const nearest = findNearest(h.pos, all, (e) => e.type === EntityType.RESOURCE);
      if (nearest) {
        if (dist(h.pos, nearest.pos) < 50) {
          nearest.health -= GATHER_SPEED;
          if (kd) {
             if (nearest.resourceType === ResourceType.TREE) kd.resources.wood += 0.8;
             else kd.resources.stone += 0.8;
          }
          if (nearest.health <= 0) h.task = 'idle';
        } else h.targetPos = nearest.pos;
      } else h.task = 'idle';
    }

    if (h.task === 'building') {
      const b = all.find(e => e.id === h.targetId) as Building;
      if (b && !b.isComplete) {
        if (dist(h.pos, b.pos) < 70) { b.progress += BUILD_SPEED; h.targetPos = undefined; }
        else h.targetPos = b.pos;
      } else h.task = 'idle';
    }

    if (h.task === 'combat') {
      let target: any = h.targetId ? all.find(e => e.id === h.targetId) : null;
      if (!target && h.targetKingdomId) {
         target = findNearest(h.pos, all, (e) => e.type === EntityType.HUMAN && (e as Human).kingdomId === h.targetKingdomId && (e as Human).role !== 'courier');
         if (!target) {
            target = findNearest(h.pos, all, (e) => e.type === EntityType.BUILDING && (e as Building).kingdomId === h.targetKingdomId);
         }
      }

      if (target && target.health > 0) {
        if (dist(h.pos, target.pos) < 60) {
          target.health -= 6;
          floats.push({ id: Math.random().toString(), text: '-6', pos: { ...target.pos }, color: 'red', life: 8 });
        } else h.targetPos = target.pos;
      } else h.task = 'idle';
    }

    if (h.task === 'eating') {
      if (kd && kd.resources.meat >= 1) { kd.resources.meat -= 1; h.hunger = 100; h.task = 'idle'; }
      else {
        const animal = findNearest(h.pos, all, (e) => e.type === EntityType.ANIMAL);
        if (animal) {
          if (dist(h.pos, animal.pos) < 60) {
            animal.health -= 12;
            if (animal.health <= 0 && kd) { kd.resources.meat += 40; kd.resources.hides += 15; h.task = 'idle'; }
          } else h.targetPos = animal.pos;
        }
      }
    }

    if (h.task === 'reproducing') {
      if (kd) { spawnHumanAt(all, h.kingdomId, h.pos); }
      h.task = 'idle';
    }

    if (h.targetPos) {
      const dx = h.targetPos.x - h.pos.x;
      const dy = h.targetPos.y - h.pos.y;
      const d = dist(h.pos, h.targetPos);
      if (d > 5) {
        const angle = Math.atan2(dy, dx);
        const speed = (h.role === 'soldier' || h.role === 'courier') ? 7 : 4.5;
        h.pos.x += Math.cos(angle) * speed;
        h.pos.y += Math.sin(angle) * speed;
      }
    }
  };

  const roamInTerritory = (h: Human, kd?: Kingdom) => {
    if (!h.targetPos || dist(h.pos, h.targetPos) < 40) {
      if (kd) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * kd.territoryRadius;
        h.targetPos = { x: kd.territoryCenter.x + Math.cos(angle) * r, y: kd.territoryCenter.y + Math.sin(angle) * r };
      } else {
        h.targetPos = { x: h.pos.x + Math.random() * 500 - 250, y: h.pos.y + Math.random() * 500 - 250 };
      }
    }
  };

  const updateAnimal = (a: Animal, all: any[], floats: FloatingText[]) => {
    if (a.isAggressive) {
      const targetHuman = findNearest(a.pos, all, (e) => e.type === EntityType.HUMAN);
      if (targetHuman && dist(a.pos, targetHuman.pos) < 300) {
        if (dist(a.pos, targetHuman.pos) < 50) {
          targetHuman.health -= 5;
          floats.push({ id: Math.random().toString(), text: '-5', pos: { ...targetHuman.pos }, color: 'orange', life: 8 });
        } else a.targetPos = targetHuman.pos;
      } else a.behavior = 'roam';
    }
    if (a.behavior === 'roam' && (!a.targetPos || dist(a.pos, a.targetPos) < 30)) {
      a.targetPos = { x: a.pos.x + Math.random() * 800 - 400, y: a.pos.y + Math.random() * 800 - 400 };
    }
    if (a.targetPos) {
      const dx = a.targetPos.x - a.pos.x;
      const dy = a.targetPos.y - a.pos.y;
      const d = dist(a.pos, a.targetPos);
      if (d > 5) {
        const angle = Math.atan2(dy, dx);
        a.pos.x += Math.cos(angle) * 2.5; a.pos.y += Math.sin(angle) * 2.5;
        a.pos.x = Math.max(0, Math.min(WORLD_SIZE, a.pos.x));
        a.pos.y = Math.max(0, Math.min(WORLD_SIZE, a.pos.y));
      }
    }
  };

  const dist = (p1: Vector2D, p2: Vector2D) => Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
  const findNearest = (pos: Vector2D, all: any[], filter: (e: any) => boolean) => {
    let bestDist = Infinity; let best: any = null;
    all.forEach(e => { if (filter(e)) { const d = dist(pos, e.pos); if (d < bestDist) { bestDist = d; best = e; } } });
    return best;
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let animationFrame: number;
    const render = () => {
      const { entities: curEntities, camera: curCamera, season: curSeason, floatingTexts: curFloats, kingdoms: curKds } = stateRef.current;
      canvas.width = window.innerWidth; canvas.height = window.innerHeight;
      ctx.fillStyle = SEASON_COLORS[curSeason]; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save(); ctx.scale(zoom, zoom); ctx.translate(-curCamera.x + canvas.width / (2 * zoom), -curCamera.y + canvas.height / (2 * zoom));

      curKds.forEach(kd => {
        ctx.strokeStyle = kd.color; ctx.lineWidth = 4; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.arc(kd.territoryCenter.x, kd.territoryCenter.y, kd.territoryRadius, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = kd.color + '10'; ctx.fill();
        ctx.font = 'bold 36px Arial'; ctx.fillStyle = kd.color; ctx.textAlign = 'center';
        ctx.fillText(kd.name, kd.territoryCenter.x, kd.territoryCenter.y - kd.territoryRadius - 30);
      });

      curEntities.forEach(e => {
        ctx.textAlign = 'center';
        if (e.type === EntityType.HUMAN) {
          const h = e as Human;
          ctx.font = h.role === 'courier' ? '42px Arial' : h.isArmy ? '38px Arial' : '28px Arial';
          ctx.fillStyle = curKds.find(k => k.id === h.kingdomId)?.color || 'white';
          ctx.beginPath(); ctx.arc(h.pos.x, h.pos.y + 5, h.isArmy ? 18 : 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(h.role === 'courier' ? '🏇' : h.isArmy ? h.armyEmoji! : '🧑', h.pos.x, h.pos.y);
          ctx.fillStyle = 'black'; ctx.fillRect(h.pos.x - 15, h.pos.y - 35, 30, 5);
          ctx.fillStyle = h.hunger < 30 ? 'orange' : 'red'; ctx.fillRect(h.pos.x - 15, h.pos.y - 35, 30 * (h.health / 100), 5);
        } else if (e.type === EntityType.ANIMAL) {
          ctx.font = '34px Arial'; ctx.fillText((e as Animal).animalType, e.pos.x, e.pos.y);
        } else if (e.type === EntityType.RESOURCE) {
          ctx.font = (e as Resource).resourceType === ResourceType.TREE ? '54px Arial' : '34px Arial';
          ctx.fillText((e as Resource).resourceType === ResourceType.TREE ? '🌲' : '🪨', e.pos.x, e.pos.y);
        } else if (e.type === EntityType.BUILDING) {
          const b = e as Building;
          ctx.font = b.buildingType === BuildingType.CASTLE ? '80px Arial' : '55px Arial';
          ctx.fillText(b.isComplete ? (b.buildingType === BuildingType.CASTLE ? '🏰' : '🏠') : '🏗️', b.pos.x, b.pos.y);
          if (!b.isComplete) {
            ctx.fillStyle = 'black'; ctx.fillRect(b.pos.x - 30, b.pos.y + 20, 60, 8);
            ctx.fillStyle = 'yellow'; ctx.fillRect(b.pos.x - 30, b.pos.y + 20, 60 * (b.progress / 100), 8);
          }
        }
      });

      curFloats.forEach(f => {
        ctx.fillStyle = f.color; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
        ctx.fillText(f.text, f.pos.x, f.pos.y - (10 - f.life) * 4);
      });

      ctx.restore(); animationFrame = requestAnimationFrame(render);
    };
    render(); return () => cancelAnimationFrame(animationFrame);
  }, [zoom]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    setCamera(prev => {
      const next = { ...prev }; const s = 120;
      if (e.key === 'w' || e.key === 'ArrowUp') next.y -= s;
      if (e.key === 's' || e.key === 'ArrowDown') next.y += s;
      if (e.key === 'a' || e.key === 'ArrowLeft') next.x -= s;
      if (e.key === 'd' || e.key === 'ArrowRight') next.x += s;
      return next;
    });
  };

  return (
    <div className="relative w-full h-screen bg-gray-900 select-none overflow-hidden font-sans" onKeyDown={handleKeyDown} tabIndex={0}>
      <canvas ref={canvasRef} className="w-full h-full cursor-crosshair" />

      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
        <div className="bg-black/80 p-5 rounded-xl backdrop-blur text-white border border-white/20 shadow-2xl">
          <h1 className="text-3xl font-black text-emerald-400">FOREST DYNASTY</h1>
          <div className="mt-2 text-sm opacity-90 uppercase tracking-widest font-mono">
            {season} • {entities.filter(e => e.type === EntityType.HUMAN).length} Population
          </div>
        </div>

        <div className="flex flex-col gap-2 pointer-events-auto max-h-[75vh] overflow-y-auto pr-2 custom-scrollbar">
          {kingdoms.map(k => {
            const curPop = entities.filter(e => e.type === EntityType.HUMAN && (e as Human).kingdomId === k.id).length;
            return (
              <div key={k.id} className="bg-black/80 p-4 rounded-xl border-l-8 shadow-2xl transition-colors duration-500" style={{ borderColor: k.color }}>
                <div className="font-black text-lg flex justify-between items-center mb-2 text-white">
                  <span className="truncate max-w-[140px]">{k.name}</span>
                  <div className="flex gap-2 items-center bg-white/10 rounded-lg p-1">
                    <button 
                      onClick={() => adjustPopulation(k.id, -1)} 
                      className="w-8 h-8 flex items-center justify-center bg-red-500/30 hover:bg-red-500 rounded-md text-white font-bold transition-all"
                    >
                      -
                    </button>
                    <span className="font-mono text-sm min-w-[24px] text-center">{curPop}</span>
                    <button 
                      onClick={() => adjustPopulation(k.id, 1)} 
                      className="w-8 h-8 flex items-center justify-center bg-green-500/30 hover:bg-green-500 rounded-md text-white font-bold transition-all"
                    >
                      +
                    </button>
                  </div>
                </div>
                {k.isAtWarWith.length > 0 && <div className="text-xs text-red-500 animate-pulse font-black mb-1">⚔️ AT WAR!</div>}
                {k.allies.length > 0 && <div className="text-xs text-cyan-400 font-black mb-1">🤝 ALLIES: {k.allies.length}</div>}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-mono text-gray-400 mt-2">
                  <div className="flex items-center gap-1">🌲 {Math.floor(k.resources.wood)}</div>
                  <div className="flex items-center gap-1">🪨 {Math.floor(k.resources.stone)}</div>
                  <div className="flex items-center gap-1">🥩 {Math.floor(k.resources.meat)}</div>
                  <div className="flex items-center gap-1">🧥 {Math.floor(k.resources.hides)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-6 right-6 flex gap-4">
        <button onClick={() => setZoom(prev => Math.min(3, prev + 0.1))} className="bg-emerald-500/30 hover:bg-emerald-500/60 text-emerald-400 w-14 h-14 flex items-center justify-center rounded-2xl border border-emerald-500/40 backdrop-blur shadow-2xl transition-all">➕</button>
        <button onClick={() => setZoom(prev => Math.max(0.05, prev - 0.1))} className="bg-emerald-500/30 hover:bg-emerald-500/60 text-emerald-400 w-14 h-14 flex items-center justify-center rounded-2xl border border-emerald-500/40 backdrop-blur shadow-2xl transition-all">➖</button>
      </div>

      <div className="absolute bottom-6 left-6 bg-black/70 p-5 rounded-2xl text-xs text-gray-300 border border-white/10 max-w-sm backdrop-blur shadow-2xl">
        <p className="font-black mb-2 uppercase text-emerald-400 tracking-wider text-sm">Kingdom Rules:</p>
        <p className="mb-1">• 🏰 Conquered kingdoms turn to their <span className="text-white">conqueror's color</span>.</p>
        <p className="mb-1">• 🗺️ Territories strictly <span className="text-white">never overlap</span> during expansion.</p>
        <p className="mb-1">• ⚔️ Total mobilization during war. Victory absorbs leftover resources.</p>
        <p>• 🏘️ Overlap prevention ensures realistic city growth.</p>
      </div>
    </div>
  );
};

export default App;
