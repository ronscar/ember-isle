// Ember Isle — the night threat: wolves that chase, circle firelight, bite, and flee.
import { BITE_COOLDOWN, BITE_DAMAGE, BUILD_KIND, EVENT, WOLF_HITS_TO_FLEE, WOLF_SPEED } from './config.js';

export function createWolves(random) {
  const list = [];
  let spawnedDay = -1; // the night the pack already spawned for

  function activeCount() {
    return list.filter((w) => w.active).length;
  }

  function spawnForNight(night) {
    const count = Math.min(4, Math.max(1, night));
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const r = random.range(640, 800);
      list.push({
        active: true,
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        hits: 0,
        state: 'chase', // chase | circle | flee
        biteCd: 0,
        fleeT: 0,
        phase: random.range(0, Math.PI * 2),
      });
    }
  }

  function clearAll() {
    for (const w of list) w.active = false;
  }

  // A club hit lands: after 3 hits the wolf flees and drops meat.
  function hitWolf(w) {
    w.hits += 1;
    if (w.hits >= WOLF_HITS_TO_FLEE) {
      w.state = 'flee';
      w.fleeT = 0;
      return EVENT.WOLF_DEAD;
    }
    return EVENT.NONE;
  }

  // Mark a night as already stocked (a screenshot scene places its own wolves).
  function markSpawned(day) {
    spawnedDay = day;
  }

  function step(dt, world, player) {
    let events = EVENT.NONE;
    if (world.state.phase === 'night' && spawnedDay !== world.state.day) {
      spawnForNight(world.state.day);
      spawnedDay = world.state.day;
    }
    const daylight = world.state.phase === 'day' || world.state.phase === 'dawn';
    for (const w of list) {
      if (!w.active) continue;
      w.biteCd = Math.max(0, w.biteCd - dt);
      const dx = player.state.x - w.x;
      const dy = player.state.y - w.y;
      const d = Math.max(1, Math.hypot(dx, dy));

      if (w.state === 'flee') {
        w.fleeT += dt;
        const mul = w.speedMul ?? 1;
        w.x -= (dx / d) * WOLF_SPEED * 1.5 * mul * dt;
        w.y -= (dy / d) * WOLF_SPEED * 1.5 * mul * dt;
        if (w.fleeT > 4 || Math.hypot(w.x, w.y) > 880) w.active = false;
        continue;
      }

      if (daylight) {
        // Daybreak sends the pack home.
        w.active = false;
        continue;
      }

      // Wolves will not cross firelight: at its edge they circle instead.
      const inLight = world.inFirelight(w.x, w.y);
      const playerInLight = world.inFirelight(player.state.x, player.state.y);
      if (inLight || playerInLight) {
        w.state = 'circle';
        if (inLight) {
          // Pushed inside the light (cut a corner while chasing): back straight out.
          const fire = world.state.buildings
            .filter((b) => b.kind === BUILD_KIND.FIRE)
            .map((b) => ({ b, d: Math.hypot(b.x - w.x, b.y - w.y) }))
            .sort((a, z) => a.d - z.d)[0];
          if (fire) {
            const ox = w.x - fire.b.x;
            const oy = w.y - fire.b.y;
            const od = Math.max(1, Math.hypot(ox, oy));
            w.x += (ox / od) * WOLF_SPEED * dt;
            w.y += (oy / od) * WOLF_SPEED * dt;
          }
          continue;
        }
        const orbit = Math.atan2(dy, dx) + Math.PI / 2;
        const tx = player.state.x + Math.cos(orbit) * 215;
        const ty = player.state.y + Math.sin(orbit) * 215;
        const ox = tx - w.x;
        const oy = ty - w.y;
        const od = Math.max(1, Math.hypot(ox, oy));
        // Never step inside the light while circling.
        const nx = w.x + (ox / od) * WOLF_SPEED * 0.8 * dt;
        const ny = w.y + (oy / od) * WOLF_SPEED * 0.8 * dt;
        if (!world.inFirelight(nx, ny)) { w.x = nx; w.y = ny; }
        continue;
      }

      w.state = 'chase';
      const nx = w.x + (dx / d) * WOLF_SPEED * dt;
      const ny = w.y + (dy / d) * WOLF_SPEED * dt;
      if (world.inFirelight(nx, ny)) {
        // The direct line crosses the firelight: slide around its edge.
        w.state = 'circle';
        const px = -dy / d;
        const py = dx / d;
        w.x += px * WOLF_SPEED * 0.8 * dt;
        w.y += py * WOLF_SPEED * 0.8 * dt;
        continue;
      }
      w.x = nx;
      w.y = ny;
      if (d < 30 && w.biteCd <= 0) {
        w.biteCd = BITE_COOLDOWN;
        events |= player.hurt(BITE_DAMAGE);
      }
    }
    return events;
  }

  return { list, activeCount, spawnForNight, markSpawned, clearAll, hitWolf, step };
}
