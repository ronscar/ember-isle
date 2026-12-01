// Ember Isle — the survivor: movement, gathering, eating, crafting, building, sleep.
import {
  BERRY_FOOD, BUILD_KIND, CLUB_COST, EVENT, GATHER_RANGE,
  GATHER_TIME, HUNGER_DRAIN, ISLAND_R, MEAT_FOOD, MEAT_HEAL,
  PLAYER_SPEED, REGEN_FED, REGEN_FIRE, SLEEP_HEAL, SLEEP_HUNGER,
  STARVE_DRAIN, SWING_RANGE, SWING_TIME,
} from './config.js';

const YIELD = { pine: 'wood', palm: 'wood', rock: 'stone', berry: 'berry' };

export function createPlayer(world) {
  const state = {
    x: 40,
    y: 60,
    facing: 0, // radians, 0 = east
    health: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0, meat: 0, club: false },
    gather: null, // { node, progress }
    swing: 0, // seconds left on the club swing
    swingHit: new Set(),
    buildMode: false,
    buildSel: BUILD_KIND.FIRE,
    score: { gathered: 0, built: 0, driven: 0, days: 0 },
    dead: false,
  };

  function totalScore() {
    return state.score.gathered * 5 + state.score.built * 20
      + state.score.driven * 30 + state.score.days * 100;
  }

  function hurt(amount) {
    if (state.dead) return EVENT.NONE;
    state.health -= amount;
    if (state.health <= 0) {
      state.health = 0;
      state.dead = true;
      return EVENT.HIT | EVENT.OVER;
    }
    return EVENT.HIT;
  }

  function update(dt, input, wolves) {
    if (state.dead) return EVENT.NONE;
    let events = EVENT.NONE;

    // --- movement (WASD / arrows), blocked by open water ---
    let mx = input.mx || 0;
    let my = input.my || 0;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    if (len > 0.01) {
      const nx = state.x + mx * PLAYER_SPEED * dt;
      const ny = state.y + my * PLAYER_SPEED * dt;
      if (Math.hypot(nx, state.y) < ISLAND_R - 12) state.x = nx;
      if (Math.hypot(state.x, ny) < ISLAND_R - 12) state.y = ny;
      state.facing = Math.atan2(my, mx);
    }

    // --- hunger, starvation, regeneration ---
    state.hunger = Math.max(0, state.hunger - HUNGER_DRAIN * dt);
    if (state.hunger <= 0) {
      state.health -= STARVE_DRAIN * dt;
    } else if (state.hunger > 55) {
      const byFire = world.inFirelight(state.x, state.y);
      state.health = Math.min(100, state.health + (byFire ? REGEN_FIRE : REGEN_FED) * dt);
    }
    if (state.health <= 0) {
      state.health = 0;
      state.dead = true;
      return events | EVENT.OVER;
    }

    // --- eating (Q): berries first, then wolf meat ---
    if (input.eat) {
      if (state.inv.berry > 0) {
        state.inv.berry -= 1;
        state.hunger = Math.min(100, state.hunger + BERRY_FOOD);
        events |= EVENT.EAT;
      } else if (state.inv.meat > 0) {
        state.inv.meat -= 1;
        state.hunger = Math.min(100, state.hunger + MEAT_FOOD);
        state.health = Math.min(100, state.health + MEAT_HEAL);
        events |= EVENT.EAT;
      }
    }

    // --- craft a club (C): 3 wood ---
    if (input.craft && !state.inv.club && state.inv.wood >= CLUB_COST) {
      state.inv.wood -= CLUB_COST;
      state.inv.club = true;
      events |= EVENT.CRAFT;
    }

    // --- build menu (B), pick 1/2, click to place ---
    if (input.buildToggle) state.buildMode = !state.buildMode;
    if (input.buildSel) state.buildSel = input.buildSel;
    if (input.place && state.buildMode && input.pointer) {
      if (world.placeBuilding(state.buildSel, input.pointer.x, input.pointer.y, state.inv)) {
        state.score.built += 1;
        events |= EVENT.BUILD;
      }
      state.buildMode = false;
    }

    // --- sleep in a shelter at night (E beside it) ---
    if (input.gather && world.state.phase === 'night' && world.nearShelter(state.x, state.y)) {
      world.sleepToDawn();
      wolves.clearAll();
      state.health = Math.min(100, state.health + SLEEP_HEAL);
      state.hunger = Math.max(0, state.hunger - SLEEP_HUNGER);
      state.gather = null;
      return events | EVENT.SLEEP;
    }

    // --- gathering: hold E (or hold the mouse) beside a node ---
    const wantGather = input.gather && !state.buildMode;
    let target = null;
    if (wantGather) {
      target = world.nearestNode(state.x, state.y, GATHER_RANGE);
      if (!target && input.pointerDown) {
        target = world.nodeAt(input.pointer.x, input.pointer.y, 52);
        if (target && Math.hypot(target.x - state.x, target.y - state.y) > GATHER_RANGE) target = null;
      }
    }
    if (target) {
      if (!state.gather || state.gather.node !== target) {
        state.gather = { node: target, progress: 0 };
      }
      state.gather.progress += dt / GATHER_TIME;
      state.facing = Math.atan2(target.y - state.y, target.x - state.x);
      if (state.gather.progress >= 1) {
        const kind = YIELD[target.kind];
        state.inv[kind] += 1;
        state.score.gathered += 1;
        target.hits -= 1;
        state.gather = null;
        events |= EVENT.GATHER;
      }
    } else {
      state.gather = null;
    }

    // --- club swing: click while holding a club ---
    if (input.place && !state.buildMode && state.inv.club && state.swing <= 0 && input.pointer) {
      state.swing = SWING_TIME;
      state.swingHit = new Set();
      state.facing = Math.atan2(input.pointer.y - state.y, input.pointer.x - state.x);
    }
    if (state.swing > 0) {
      state.swing -= dt;
      const cx = state.x + Math.cos(state.facing) * 44;
      const cy = state.y + Math.sin(state.facing) * 44;
      for (const w of wolves.list) {
        if (!w.active || w.state === 'flee' || state.swingHit.has(w)) continue;
        if (Math.hypot(w.x - cx, w.y - cy) < SWING_RANGE) {
          state.swingHit.add(w);
          const ev = wolves.hitWolf(w);
          events |= ev;
          if (ev & EVENT.WOLF_DEAD) {
            state.score.driven += 1;
            state.inv.meat += 1; // the driven-off wolf drops meat
          }
        }
      }
    }

    return events;
  }

  return { state, update, hurt, totalScore };
}
