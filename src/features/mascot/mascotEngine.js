import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = '/models/thankan-chettan.glb';
const IDLE = 'idle_chaya';
const MOOD_MORPHS = ['mood_payday', 'mood_judging', 'mood_shocked', 'mood_saved'];
const WALK = 'walk';
const WALK_SPEED = 0.62; // metres per second at which the walk clip's planted feet don't slide
const WALK_MAX_SECONDS = 4.5; // wide desktop windows: walk faster rather than keep the user waiting
const WALK_TURN = -1.2; // radians: faces left, still showing some of his face
const TURN_SECONDS = 0.55;
const SLOW_SECONDS = 0.35;
const VIEW_METRES = 1.83; // character-space height covered by the canvas
const CANVAS_ASPECT = 1.5; // wider than the character so swinging and shocked arms aren't cropped
const FRAME_INTERVAL = 1 / 32; // ~30fps is plenty at this size and is kinder to phone batteries

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function createScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, CANVAS_ASPECT, 0.1, 20);
  camera.position.set(0, 0.95, 4.72);
  camera.lookAt(0, 0.86, 0);

  scene.add(new THREE.AmbientLight(0xf4f1ec, 1.35));
  for (const [color, intensity, x, y, z] of [
    [0xffffff, 1.85, 1.8, 2.6, 2.4],
    [0xe05319, 0.9, -2.0, 1.8, -1.5],
    [0x9e1b08, 0.35, -1.5, 0.6, 1.8],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  return { scene, camera };
}

/**
 * Loads Thankan Chettan once and returns a stage that lends its single canvas to whichever
 * on-screen host has the highest priority (expense sheet > home). It lives for the
 * app's lifetime, so there is never more than one WebGL context; it stops drawing with no host.
 */
export async function createMascotStage() {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });

  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const { scene, camera } = createScene();
  const model = gltf.scene;
  scene.add(model);

  const morphMeshes = [];
  model.traverse((child) => {
    if (!child.isMesh) return;
    // Skinned bounds go stale once he walks in, which would wrongly hide small parts (pen, mouth)
    child.frustumCulled = false;
    if (child.morphTargetDictionary) morphMeshes.push(child);
  });

  const mixer = new THREE.AnimationMixer(model);
  const tracks = {};
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    if (clip.name !== IDLE && clip.name !== WALK) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    tracks[clip.name] = { action, weight: 0, from: 0 };
  }

  let current = null;
  let fadeTime = 0;
  let fadeLength = 0;

  function switchTo(name, fade) {
    const next = tracks[name];
    if (!next) return;
    for (const track of Object.values(tracks)) track.from = track.weight;
    if (current === name) next.from = 1;
    next.action.reset().play();
    current = name;
    fadeTime = 0;
    fadeLength = fade;
    applyFade();
  }

  function applyFade() {
    const u = fadeLength > 0 ? Math.min(1, fadeTime / fadeLength) : 1;
    for (const [name, track] of Object.entries(tracks)) {
      track.weight = track.from * (1 - u) + (name === current ? u : 0);
      track.action.setEffectiveWeight(track.weight);
      if (track.weight === 0 && name !== current) track.action.stop();
    }
  }

  mixer.addEventListener('finished', ({ action }) => {
    if (tracks[current]?.action === action) switchTo(IDLE, 0.35);
  });

  let blinkAt = 2.5;
  let blinkPhase = -1;

  function applyFace(mood, delta) {
    let blink = 0;
    if (delta > 0) {
      blinkAt -= delta;
      if (blinkAt <= 0) {
        blinkPhase = 0;
        blinkAt = 3.5 + Math.random() * 3;
      }
      if (blinkPhase >= 0) {
        blinkPhase += delta * 14;
        if (blinkPhase >= Math.PI) blinkPhase = -1;
        else blink = Math.sin(blinkPhase);
      }
    }
    const ease = delta > 0 ? Math.min(1, delta * 8) : 1;
    for (const { morphTargetDictionary: dict, morphTargetInfluences: weights } of morphMeshes) {
      for (const name of MOOD_MORPHS) {
        const i = dict[name];
        if (i !== undefined) weights[i] += ((name === mood ? 1 : 0) - weights[i]) * ease;
      }
      if (dict.blink !== undefined) weights[dict.blink] = blink;
    }
  }

  // Walk-in: the host element slides from the right edge of the window to its place
  let walk = null;

  function startWalk(host, onArrive) {
    if (host !== activeHost) return;
    endWalk();
    if (prefersReducedMotion()) {
      onArrive?.();
      return;
    }
    const { element } = host;
    const height = element.clientHeight || 1;
    const { left } = element.getBoundingClientRect();
    const distance = Math.max(height, document.documentElement.clientWidth - left + height * 0.15);
    const naturalSeconds = distance / ((height / VIEW_METRES) * WALK_SPEED);
    const seconds = Math.min(WALK_MAX_SECONDS, naturalSeconds / 1.15);
    walk = { element, distance, seconds, elapsed: 0, onArrive };
    switchTo(WALK, 0);
    tracks[WALK]?.action.setEffectiveTimeScale(Math.min(1.7, naturalSeconds / seconds));
    updateWalk(0);
  }

  function updateWalk(delta) {
    if (!walk) return;
    walk.elapsed += delta;
    const left = Math.max(0, walk.seconds - walk.elapsed);
    const speed = walk.distance / (walk.seconds - SLOW_SECONDS / 2);
    const offset =
      left > SLOW_SECONDS
        ? speed * (left - SLOW_SECONDS / 2)
        : (speed * left * left) / (2 * SLOW_SECONDS);
    walk.element.style.transform = `translateX(${offset.toFixed(1)}px)`;
    model.rotation.y = WALK_TURN * THREE.MathUtils.smoothstep(left, 0, TURN_SECONDS);
    if (left <= SLOW_SECONDS && current === WALK) switchTo(IDLE, SLOW_SECONDS);
    if (left === 0) {
      const { onArrive } = walk;
      endWalk();
      onArrive?.();
    }
  }

  function endWalk() {
    if (!walk) return;
    walk.element.style.transform = '';
    walk = null;
    model.rotation.y = 0;
    if (current === WALK) switchTo(IDLE, 0);
  }

  const hosts = [];
  let activeHost = null;
  let rafId = 0;
  let lastTime = 0;

  function draw(delta) {
    if (!activeHost) return;
    updateWalk(delta);
    fadeTime += delta;
    applyFade();
    mixer.update(delta);
    applyFace(activeHost.mood, delta);
    renderer.render(scene, camera);
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const delta = (now - lastTime) / 1000;
    if (delta < FRAME_INTERVAL) return;
    lastTime = now;
    draw(Math.min(delta, 0.1));
  }

  function refresh() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (!activeHost) return;
    if (prefersReducedMotion()) {
      const onArrive = walk?.onArrive;
      endWalk();
      switchTo(IDLE, 0);
      draw(0);
      onArrive?.();
      return;
    }
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function resize() {
    const height = activeHost?.element.clientHeight;
    if (!height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.round(height * CANVAS_ASPECT), height);
    draw(0);
  }

  const resizeObserver = new ResizeObserver(resize);

  function pickHost() {
    const next = hosts.reduce((best, h) => (!best || h.priority >= best.priority ? h : best), null);
    if (next === activeHost) return;
    endWalk();
    if (activeHost) resizeObserver.unobserve(activeHost.element);
    activeHost = next;
    if (next) {
      next.element.appendChild(canvas);
      resizeObserver.observe(next.element);
      resize();
    } else {
      canvas.remove();
    }
    refresh();
  }

  function play(host, clip) {
    if (host !== activeHost || prefersReducedMotion()) return;
    switchTo(clip, 0.2);
  }

  window
    .matchMedia?.('(prefers-reduced-motion: reduce)')
    .addEventListener?.('change', refresh);
  canvas.addEventListener('webglcontextrestored', refresh);

  switchTo(IDLE, 0);
  renderer.compile(scene, camera); // now, rather than as a stutter on his first step

  return {
    attach(element, { priority = 0, mood = null } = {}) {
      const host = { element, priority, mood };
      hosts.push(host);
      pickHost();
      return {
        play: (name) => play(host, name),
        walkIn: (onArrive) => startWalk(host, onArrive),
        setMood(nextMood) {
          host.mood = nextMood;
          if (host === activeHost && prefersReducedMotion()) draw(0);
        },
        detach() {
          hosts.splice(hosts.indexOf(host), 1);
          pickHost();
        },
      };
    },
  };
}
