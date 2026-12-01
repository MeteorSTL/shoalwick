// SHOALWICK entry point: sizes the canvas, runs the fixed-step loop and moves between the title,
// play, pause and game-over screens. With ?shot=<scene> it renders a screenshot scene instead.

import { DEFAULT_SEED, STEP } from './config.js';
import { createState, stepSimulation } from './simulation.js';
// The dossier follows static imports. Keep the simulation and scene before supplemental effects.
import { createSceneCache, drawScene } from './render/scene.js';
import { createInput, drainInput, readMovement } from './input.js';
import { createAudio, playEventSounds, setMuted, unlockAudio, updateAmbience } from './audio/sfx.js';
import { collectActions, createControls, noteChestEvents } from './controls.js';
import { drawGameOverScreen, drawPauseScreen, drawTitleScreen } from './ui/screens.js';
import { noteCampEvents } from './ui/campLog.js';
import { createCamera, snapCamera, updateCamera } from './render/camera.js';
import { createParticleSystem, ingestEvents, updateParticles } from './render/particles.js';
// shots.js (the screenshot scenes) is loaded on demand below: players never download it.

/** The logical canvas: every layout, HUD and screenshot is laid out at this size, then scaled to fit. */
const VIEW = { width: 1280, height: 720 };
/** Longest real time one frame may simulate, so a tab woken from sleep does not fast-forward a night. */
const MAX_FRAME = 0.25;
const BEST_KEY = 'shoalwick.best';
/** Seconds the world freezes when a blow lands (hit-stop), by how hard it was. */
const HITSTOP = { hit: 0.05, pierce: 0.12, boss: 0.3 };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(nights) {
  try {
    if (nights > readBest()) localStorage.setItem(BEST_KEY, String(nights));
  } catch {
    // Private mode: the record lasts only this visit.
  }
}

function newRun(seed) {
  const state = createState(seed);
  const camera = createCamera(state.player.x, state.player.y);
  snapCamera(camera, state, VIEW.width, VIEW.height);
  return {
    state, camera,
    cache: createSceneCache(state),
    fx: createParticleSystem(),
    controls: createControls(),
    tally: { built: 0, felled: 0, gathered: 0 },
  };
}

/** Folds one step's events into the run's tally, the particles and the screen-reader line. */
function absorbEvents(run, events) {
  const { tally, state } = run;
  for (const event of events) {
    if (event.type === 'build') tally.built += 1;
    else if (event.type === 'gather') tally.gathered += event.count ?? 1;
    else if (event.type === 'kill') tally.felled += 1;
    else if (event.type === 'phase') statusLine.textContent = `Day ${event.day}, ${event.phase}.`;
    // Hit-stop: the world holds still for a beat when a blow lands, longest for a dash-pierce.
    if (event.type === 'pierce') game.hitstop = Math.max(game.hitstop, HITSTOP.pierce);
    else if (event.type === 'hit') game.hitstop = Math.max(game.hitstop, event.pierce ? HITSTOP.pierce : HITSTOP.hit);
    else if (event.type === 'kill' && event.kind === 'wickeater') game.hitstop = Math.max(game.hitstop, HITSTOP.boss);
  }
  noteChestEvents(run.controls, events);
  noteCampEvents(run.controls.log, events, state);
  ingestEvents(run.fx, state, run.camera);
  playEventSounds(audio, state);
}

function startGame() {
  const run = newRun(game.seed);
  game.seed = (game.seed * 1103515245 + 12345) >>> 0;
  Object.assign(game, { run, screen: 'play', accumulator: 0, pending: [], hitstop: 0 });
  statusLine.textContent = 'Day 1. Gather driftwood and stone before dusk.';
}

/** One frame of play: input → fixed simulation steps → camera and particles. */
function updatePlay(dt) {
  const { run } = game;
  const frame = drainInput(input);
  if (frame.pressed.includes('KeyM')) setMuted(audio, !audio.muted);
  if (frame.pressed.includes('Escape') || frame.pressed.includes('KeyP')) {
    game.screen = 'paused';
    return;
  }
  // Actions from a frame that ran no step wait for the next step rather than vanish.
  let queued = [...game.pending, ...collectActions(run.controls, frame, input, run.state, run.camera, VIEW, dt)];
  if (game.hitstop > 0) {
    // Frozen on impact: input queues up and the camera keeps shaking, but no step runs.
    game.hitstop = Math.max(0, game.hitstop - dt);
    game.pending = queued;
    updateCamera(run.camera, run.state, VIEW.width, VIEW.height, dt, input.pointer.inside ? input.pointer : null);
    return;
  }
  game.accumulator = Math.min(game.accumulator + dt, MAX_FRAME);
  while (game.accumulator >= STEP) {
    const events = stepSimulation(run.state, { ...readMovement(input), actions: queued });
    queued = [];
    absorbEvents(run, events);
    game.accumulator -= STEP;
    if (run.state.status !== 'playing') break;
  }
  game.pending = queued;
  updateCamera(run.camera, run.state, VIEW.width, VIEW.height, dt, input.pointer.inside ? input.pointer : null);
  updateParticles(run.fx, run.state, dt);
  updateAmbience(audio, run.state, dt);
  if (run.state.status === 'dead') {
    saveBest(run.state.time.nightsSurvived);
    game.screen = 'over';
    game.overAt = game.clock;
  }
}

function update(dt) {
  game.clock += dt;
  if (game.screen === 'play') {
    updatePlay(dt);
    return;
  }

  const frame = drainInput(input);
  const confirm = frame.clicks.length > 0 || frame.pressed.some((code) => code === 'Enter' || code === 'Space');
  if (game.screen === 'title' && confirm) startGame();
  else if (game.screen === 'paused' && (frame.pressed.includes('Escape') || frame.pressed.includes('KeyP') || confirm)) game.screen = 'play';
  else if (game.screen === 'over' && game.clock - game.overAt > 0.8 && (confirm || frame.pressed.includes('KeyR'))) startGame();

  // The title drifts slowly over a living island at dusk.
  if (game.screen === 'title') {
    const { run } = game;
    run.camera.x += Math.cos(game.clock * 0.07) * dt * 9;
    run.camera.y += Math.sin(game.clock * 0.05) * dt * 6;
    updateParticles(run.fx, run.state, dt);
  }
}

function render() {
  const { run } = game;
  drawScene(ctx, VIEW, run.state, run.camera, run.cache, run.fx, run.controls, { hud: game.screen !== 'title' });
  if (game.screen === 'title') drawTitleScreen(ctx, VIEW, game.clock, readBest());
  else if (game.screen === 'paused') drawPauseScreen(ctx, VIEW);
  else if (game.screen === 'over') {
    const { state, tally } = run;
    drawGameOverScreen(ctx, VIEW, game.clock - game.overAt, {
      ...tally, day: state.time.day, nights: state.time.nightsSurvived, cause: state.deathCause, best: readBest(),
    });
  }
}

/** A dusk island for the title screen to float over: the real rules, advanced to the first evening. */
function titleRun() {
  const run = newRun(DEFAULT_SEED);
  while (run.state.time.phase !== 'dusk') stepSimulation(run.state, {});
  for (let tick = 0; tick < 240; tick += 1) stepSimulation(run.state, {});
  snapCamera(run.camera, run.state, VIEW.width, VIEW.height);
  return run;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const input = createInput(canvas, VIEW);
const audio = createAudio();
// Browsers start sound only after a gesture: the first key or click opens the audio context.
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => unlockAudio(audio), { capture: true });
const game = { screen: 'title', clock: 0, accumulator: 0, seed: DEFAULT_SEED, overAt: 0, pending: [], run: null, hitstop: 0 };

if (shot) {
  const { renderShot } = await import('./shots.js');
  renderShot(ctx, VIEW, shot, Number(params.get('seed')) || DEFAULT_SEED);
  document.title = `SHOALWICK · ${shot}`;
} else {
  game.run = titleRun();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
