// Ember Isle — boot, the fixed-step loop, screens, and the ?shot= scene hook.
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createWolves } from './wolves.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { setupShot } from './shots.js';
import { EVENT, ISLAND_R, STEP } from './config.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const random = createRandom(seed);
const audio = createAudio();

let world = createWorld(random);
let player = createPlayer(world);
let wolves = createWolves(random);
let screen = 'title';
let autopilot = null;
let shotMode = false;
let lastLive = { pointer: { x: 0, y: 0 } };

if (shotName) {
  autopilot = setupShot(shotName, { world, player, wolves, random });
  if (autopilot) {
    screen = 'play';
    shotMode = true;
  }
}

const renderer = createRenderer(canvas);
const input = createInput(canvas);

function restart() {
  const r2 = createRandom(seed);
  world = createWorld(r2);
  player = createPlayer(world);
  wolves = createWolves(r2);
  if (shotMode && shotName) {
    autopilot = setupShot(shotName, { world, player, wolves, random: r2 });
  }
  screen = shotMode ? 'play' : 'title';
}

// Debug / test hook: lets a headless check read the live game state.
window.__ember = { get world() { return world; }, get player() { return player; }, get wolves() { return wolves; }, get screen() { return screen; } };

function camera() {
  const clamp = (v) => Math.max(-ISLAND_R - 200, Math.min(ISLAND_R + 200, v));
  return { x: clamp(player.state.x) - 640, y: clamp(player.state.y) - 400 };
}

function handleEvents(events) {
  if (events & EVENT.NIGHT) {
    audio.night();
  }
  if (events & EVENT.DAY) {
    player.state.score.days = world.state.day - 1;
    audio.dawn();
  }
  if (events & EVENT.WIN) {
    screen = 'win';
    audio.win();
  }
  if (events & EVENT.OVER) {
    screen = 'over';
    audio.over();
  }
  if (events & EVENT.GATHER) audio.gather();
  if (events & EVENT.BUILD) audio.build();
  if (events & EVENT.EAT) audio.eat();
  if (events & EVENT.CRAFT) audio.craft();
  if (events & EVENT.HIT) audio.bite();
  if (events & EVENT.WOLF_DEAD) audio.wolfDown();
  if (events & EVENT.SLEEP) audio.dawn();
}

function stepGame(dt) {
  const cam = camera();
  const live = autopilot ? autopilot() : input.poll(cam.x, cam.y);
  lastLive = live;
  if (!shotMode) {
    if (live.restart) { restart(); return; }
    if (live.mute) audio.toggleMute();
    if (screen === 'title' && live.start) {
      screen = 'play';
      audio.resume();
      return;
    }
    if (screen === 'play' && live.pause) { screen = 'pause'; return; }
    if (screen === 'pause' && live.pause) { screen = 'play'; return; }
    if ((screen === 'win' || screen === 'over') && live.start) { restart(); return; }
    if (screen !== 'play') return;
  }
  // In shot mode the clock is frozen so the scene stays in its phase;
  // the survivor, the wolves and the gather channel still play forward.
  let events = EVENT.NONE;
  if (!shotMode) events |= world.step(dt);
  events |= player.update(dt, live, wolves);
  events |= wolves.step(dt, world, player);
  handleEvents(events);
}

let last = performance.now();
let acc = 0;
let animT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    stepGame(STEP);
    acc -= STEP;
    guard += 1;
  }
  animT += dt;
  renderer.render(world, player, wolves, screen, lastLive.pointer, random, animT);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
