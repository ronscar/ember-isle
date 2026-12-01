// Ember Isle — the island itself: terrain, resource nodes, buildings, the clock.
import {
  BUILD_KIND, COST, DAY_LENGTH, DUSK_END, DAY_END, EVENT, ISLAND_R,
  NIGHT_END, NODE_HITS, NODE_KIND, SAND_R, WIN_DAY,
} from './config.js';

export function phaseAt(time) {
  if (time < DAY_END) return 'day';
  if (time < DUSK_END) return 'dusk';
  if (time < NIGHT_END) return 'night';
  return 'dawn';
}

function scatterNodes(random) {
  const nodes = [];
  const kinds = [NODE_KIND.PINE, NODE_KIND.PINE, NODE_KIND.PALM, NODE_KIND.ROCK, NODE_KIND.BERRY, NODE_KIND.BERRY];
  let guard = 0;
  while (nodes.length < 34 && guard < 900) {
    guard += 1;
    const a = random.range(0, Math.PI * 2);
    const r = Math.sqrt(random.next()) * 760;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 110)) continue;
    const kind = kinds[nodes.length % kinds.length];
    nodes.push({ kind, x, y, hits: NODE_HITS, maxHits: NODE_HITS, sway: random.range(0, Math.PI * 2) });
  }
  return nodes;
}

export function createWorld(random) {
  const state = {
    time: 8, // morning of day 1
    day: 1,
    phase: 'day',
    nodes: scatterNodes(random),
    buildings: [],
    nightSpawned: false,
    won: false,
  };

  function terrainAt(x, y) {
    const d = Math.hypot(x, y);
    if (d > ISLAND_R) return 'water';
    if (d > SAND_R) return 'sand';
    return 'grass';
  }

  function nearestNode(x, y, maxD) {
    let best = null;
    let bestD = maxD;
    for (const n of state.nodes) {
      if (n.hits <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  function nodeAt(x, y, range) {
    for (const n of state.nodes) {
      if (n.hits <= 0) continue;
      if (Math.hypot(n.x - x, n.y - y) <= range) return n;
    }
    return null;
  }

  function inFirelight(x, y) {
    return state.buildings.some(
      (b) => b.kind === BUILD_KIND.FIRE && Math.hypot(b.x - x, b.y - y) < 195,
    );
  }

  function nearShelter(x, y) {
    return state.buildings.some(
      (b) => b.kind === BUILD_KIND.SHELTER && Math.hypot(b.x - x, b.y - y) < 90,
    );
  }

  function canAfford(kind, inv) {
    const c = COST[kind];
    return inv.wood >= c.wood && inv.stone >= c.stone;
  }

  function placeBuilding(kind, x, y, inv) {
    if (!canAfford(kind, inv)) return false;
    const t = terrainAt(x, y);
    if (t !== 'grass' && t !== 'sand') return false;
    if (state.buildings.some((b) => Math.hypot(b.x - x, b.y - y) < 70)) return false;
    if (state.nodes.some((n) => n.hits > 0 && Math.hypot(n.x - x, n.y - y) < 46)) return false;
    const c = COST[kind];
    inv.wood -= c.wood;
    inv.stone -= c.stone;
    state.buildings.push({ kind, x, y, born: state.time });
    return true;
  }

  function regrow() {
    for (const n of state.nodes) n.hits = n.maxHits;
  }

  // Advance the clock one step. Returns event bits: NIGHT, DAY, WIN.
  function step(dt) {
    let events = EVENT.NONE;
    const before = state.phase;
    state.time += dt;
    if (state.time >= DAY_LENGTH) {
      state.time -= DAY_LENGTH;
      state.day += 1;
      state.nightSpawned = false;
      regrow();
      events |= EVENT.DAY;
      if (state.day >= WIN_DAY && !state.won) {
        state.won = true;
        events |= EVENT.WIN;
      }
    }
    state.phase = phaseAt(state.time);
    if (before !== 'night' && state.phase === 'night' && !state.nightSpawned) {
      state.nightSpawned = true;
      events |= EVENT.NIGHT;
    }
    return events;
  }

  // Sleeping fast-forwards to dawn and clears the night.
  function sleepToDawn() {
    state.time = NIGHT_END + 0.5;
    state.phase = 'dawn';
  }

  return {
    state,
    terrainAt,
    nearestNode,
    nodeAt,
    inFirelight,
    nearShelter,
    canAfford,
    placeBuilding,
    regrow,
    step,
    sleepToDawn,
  };
}
