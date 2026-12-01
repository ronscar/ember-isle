// Ember Isle — the four screenshot scenes (?shot=day|build|night|dawn&seed=N).
// Each scene presets the world, then an autopilot plays it forward so the shot
// shows the game alive: gathering mid-channel, wolves closing in, a wolf fleeing.
import { BUILD_KIND, NODE_KIND } from './config.js';
import { phaseAt } from './world.js';

function stockUp(player) {
  player.state.inv.wood = 14;
  player.state.inv.stone = 8;
  player.state.inv.berry = 4;
  player.state.inv.meat = 1;
  player.state.inv.club = true;
}

function raiseCamp(world, player, fx, fy, sx, sy) {
  world.placeBuilding(BUILD_KIND.FIRE, player.state.x + fx, player.state.y + fy, player.state.inv);
  world.placeBuilding(BUILD_KIND.SHELTER, player.state.x + sx, player.state.y + sy, player.state.inv);
}

function idleInput() {
  return {
    mx: 0, my: 0, gather: false, eat: false, craft: false,
    buildToggle: false, buildSel: null, place: false,
    pointer: { x: 0, y: 0 }, pointerDown: false,
  };
}

function toward(px, py, tx, ty, maxD) {
  const dx = tx - px;
  const dy = ty - py;
  const d = Math.max(1, Math.hypot(dx, dy));
  if (d <= maxD) return { mx: 0, my: 0 };
  return { mx: dx / d, my: dy / d };
}

export function setupShot(name, ctx) {
  const { world, player, wolves } = ctx;
  const p = player.state;

  if (name === 'day') {
    world.state.time = 16; // morning
    world.state.phase = phaseAt(16);
    world.state.day = 1;
    const pine = world.state.nodes.find((n) => n.kind === NODE_KIND.PINE && n.hits > 0)
      || world.state.nodes[0];
    p.x = pine.x - 52;
    p.y = pine.y + 24;
    p.health = 92;
    p.hunger = 84;
    p.inv.wood = 2;
    p.inv.berry = 1;
    return () => {
      const input = idleInput();
      // Walk to the nearest node that still has hits, then hold E on it.
      const target = world.nearestNode(p.x, p.y, 4000);
      if (target) {
        const move = toward(p.x, p.y, target.x, target.y, 58);
        input.mx = move.mx;
        input.my = move.my;
      }
      input.gather = true; // hold E: the progress ring stays visible
      return input;
    };
  }

  if (name === 'build') {
    world.state.time = 60; // late afternoon, golden light
    world.state.phase = phaseAt(60);
    world.state.day = 1;
    p.x = 0;
    p.y = 40;
    stockUp(player);
    raiseCamp(world, player, 80, 30, -110, 70);
    return () => idleInput();
  }

  if (name === 'night') {
    world.state.time = 96; // deep night
    world.state.phase = phaseAt(96);
    world.state.day = 2;
    p.x = 0;
    p.y = 40;
    stockUp(player);
    // Fire just outside the survivor's own light radius, so the pack chases
    // the survivor directly instead of circling the fire.
    raiseCamp(world, player, 230, -30, -150, 90);
    world.state.nightSpawned = true;
    wolves.markSpawned(2); // this scene places its own three wolves
    const spots = [[-240, -170], [360, -210], [150, 210]];
    for (const [dx, dy] of spots) {
      wolves.list.push({
        active: true, x: p.x + dx, y: p.y + dy, hits: 0,
        state: 'chase', biteCd: 0, fleeT: 0, phase: 0,
      });
    }
    return () => {
      const input = idleInput();
      const near = wolves.list.find((w) => w.active && w.state !== 'flee'
        && Math.hypot(w.x - p.x, w.y - p.y) < 110);
      if (near) {
        input.place = true;
        input.pointer = { x: near.x, y: near.y };
        return input;
      }
      // Hold a post just outside the firelight so the pack comes to the
      // survivor — and the campfire stays in frame.
      const fire = world.state.buildings.find((b) => b.kind === BUILD_KIND.FIRE);
      if (fire) {
        const hx = fire.x - 225;
        const hy = fire.y + 20;
        const move = toward(p.x, p.y, hx, hy, 24);
        input.mx = move.mx;
        input.my = move.my;
      }
      return input;
    };
  }

  if (name === 'dawn') {
    world.state.time = 116.5; // first light of day 3
    world.state.phase = phaseAt(116.5);
    world.state.day = 3;
    p.x = 0;
    p.y = 40;
    p.health = 88;
    p.hunger = 70;
    stockUp(player);
    raiseCamp(world, player, 80, 30, -110, 70);
    // One wolf, already driven off, loping away slowly so it is still in
    // frame when the screenshot lands a few seconds later.
    wolves.list.push({
      active: true, x: p.x + 260, y: p.y - 140, hits: 3,
      state: 'flee', biteCd: 0, fleeT: 0, phase: 0, speedMul: 0.25,
    });
    return () => idleInput();
  }

  return null;
}
