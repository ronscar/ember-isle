// Ember Isle — keyboard and pointer input, with edge-triggered actions.
import { BUILD_KIND } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  let pointer = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
  let pressed = new Set();

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'gather', KeyQ: 'eat', KeyC: 'craft', KeyB: 'build',
    KeyP: 'pause', KeyM: 'mute', KeyR: 'restart', Space: 'start',
    Digit1: 'selFire', Digit2: 'selShelter',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'start'].includes(action)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    keys.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  }
  function toWorld(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * canvas.width,
      y: ((clientY - r.top) / r.height) * canvas.height,
    };
  }
  function onPointerMove(e) {
    const p = toWorld(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
  }
  function onPointerDown(e) {
    const p = toWorld(e.clientX, e.clientY);
    pointer = { x: p.x, y: p.y, down: true, worldX: p.x, worldY: p.y };
    pressed.add('place');
  }
  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // One frame's worth of input. Edge flags are consumed here.
  function poll(camX, camY) {
    const mx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const my = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    const out = {
      mx,
      my,
      gather: keys.has('gather') || pointer.down,
      pointerDown: pointer.down,
      eat: pressed.has('eat'),
      craft: pressed.has('craft'),
      buildToggle: pressed.has('build'),
      buildSel: pressed.has('selFire') ? BUILD_KIND.FIRE : pressed.has('selShelter') ? BUILD_KIND.SHELTER : null,
      place: pressed.has('place'),
      pause: pressed.has('pause'),
      mute: pressed.has('mute'),
      restart: pressed.has('restart'),
      start: pressed.has('start'),
      pointer: { x: pointer.x + camX, y: pointer.y + camY },
    };
    pressed = new Set();
    return out;
  }

  return { poll };
}
