import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MOOD_MORPHS = ['mood_payday', 'mood_judging', 'mood_shocked', 'mood_saved'];

function getReactionClipName(mood) {
  if (mood === 'mood_judging') return 'react_judging';
  if (mood === 'mood_shocked') return 'react_shocked';
  return 'react_saved';
}

export default function UncleModel({
  mood = 'mood_payday',
  replayToken = 0,
  reactionToken = 0,
  onFallback,
}) {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const moodRef = useRef(mood);
  moodRef.current = mood;

  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const activeActionRef = useRef(null);
  const morphTargetsRef = useRef([]);
  const isReadyRef = useRef(false);

  const playClipWithReturn = (clipName, fadeIn = 0.2) => {
    const mixer = mixerRef.current;
    const actions = actionsRef.current;
    const nextAction = actions[clipName];
    const idleAction = actions.idle_chaya;
    if (!mixer || !nextAction) return;

    const prevAction = activeActionRef.current;
    nextAction.reset();
    nextAction.setLoop(THREE.LoopOnce, 1);
    nextAction.clampWhenFinished = true;
    nextAction.play();

    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeIn, true);
    }
    activeActionRef.current = nextAction;

    const onFinished = (e) => {
      if (e.action !== nextAction) return;
      mixer.removeEventListener('finished', onFinished);
      if (idleAction && activeActionRef.current === nextAction) {
        idleAction.reset();
        idleAction.setLoop(THREE.LoopRepeat, Infinity);
        idleAction.play();
        nextAction.crossFadeTo(idleAction, 0.35, true);
        activeActionRef.current = idleAction;
      }
    };
    mixer.addEventListener('finished', onFinished);
  };

  // Initialize Three.js scene & load GLB once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      setWebglFailed(true);
      onFallback?.();
      return;
    }

    const width = container.clientWidth || 120;
    const height = container.clientHeight || 150;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.86, 3.15);
    camera.lookAt(0, 0.82, 0);

    // Warm PaisaEvide? 3-point lighting
    const ambient = new THREE.AmbientLight(0xf4f1ec, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(1.8, 2.6, 2.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe05319, 0.9);
    rimLight.position.set(-2.0, 1.8, -1.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x9e1b08, 0.35);
    fillLight.position.set(-1.5, 0.6, 1.8);
    scene.add(fillLight);

    let disposed = false;
    let rafId = 0;
    const clock = new THREE.Clock();
    let nextBlinkTime = 2.8;
    let blinkProgress = -1;

    const loader = new GLTFLoader();
    loader.load(
      '/models/paisaevide-uncle.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        // GLB faces -Y in Blender (+Z up -> -Z in Y-up, so rotate Y by PI to face camera)
        model.rotation.y = Math.PI;
        scene.add(model);

        const meshesWithMorphs = [];
        model.traverse((child) => {
          if (child.isMesh && child.morphTargetDictionary && child.morphTargetInfluences) {
            meshesWithMorphs.push(child);
          }
        });
        morphTargetsRef.current = meshesWithMorphs;

        const mixer = new THREE.AnimationMixer(model);
        mixerRef.current = mixer;

        const actions = {};
        for (const clip of gltf.animations || []) {
          actions[clip.name] = mixer.clipAction(clip);
        }
        actionsRef.current = actions;
        isReadyRef.current = true;

        if (actions.enter_right) {
          playClipWithReturn('enter_right', 0.1);
        } else if (actions.idle_chaya) {
          actions.idle_chaya.setLoop(THREE.LoopRepeat, Infinity).play();
          activeActionRef.current = actions.idle_chaya;
        }
      },
      undefined,
      () => {
        if (!disposed) {
          setWebglFailed(true);
          onFallback?.();
        }
      }
    );

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }

      // Smoothly blend morph targets for active mood + periodic blink
      if (elapsed >= nextBlinkTime && blinkProgress < 0) {
        blinkProgress = 0;
        nextBlinkTime = elapsed + 3.2 + Math.random() * 2.2;
      }
      let blinkWeight = 0;
      if (blinkProgress >= 0) {
        blinkProgress += delta * 6.5;
        if (blinkProgress >= Math.PI) {
          blinkProgress = -1;
        } else {
          blinkWeight = Math.sin(blinkProgress);
        }
      }

      const targetMood = moodRef.current;
      for (const mesh of morphTargetsRef.current) {
        const dict = mesh.morphTargetDictionary;
        const inf = mesh.morphTargetInfluences;
        for (const name of MOOD_MORPHS) {
          const idx = dict[name];
          if (idx !== undefined) {
            const goal = name === targetMood ? 1.0 : 0.0;
            inf[idx] += (goal - inf[idx]) * Math.min(1, delta * 8);
          }
        }
        if (dict.blink !== undefined) {
          inf[dict.blink] = blinkWeight;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      isReadyRef.current = false;
      cancelAnimationFrame(rafId);
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Replay entrance clip when replayToken increments
  useEffect(() => {
    if (!isReadyRef.current || replayToken === 0) return;
    if (actionsRef.current.enter_right) {
      playClipWithReturn('enter_right', 0.15);
    }
  }, [replayToken]);

  // Trigger reaction clip when mood/line reactionToken increments
  useEffect(() => {
    if (!isReadyRef.current || reactionToken === 0) return;
    const clip = getReactionClipName(mood);
    if (actionsRef.current[clip]) {
      playClipWithReturn(clip, 0.2);
    }
  }, [reactionToken, mood]);

  if (webglFailed) {
    return (
      <div
        className="w-full h-full rounded-2xl bg-[#F4F1EC] dark:bg-[#171A21] border border-[#9E1B08]/25 flex flex-col items-center justify-center p-2 text-center shadow-md"
        aria-label="PaisaEvide? Uncle 2D fallback"
      >
        <img
          src="/og-image.png"
          alt="PaisaEvide? Uncle"
          className="w-12 h-12 rounded-xl object-cover mb-1"
        />
        <span className="font-sans text-[10px] font-semibold text-[#111111] dark:text-[#F4F1EC]">
          Uncle
        </span>
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full" />;
}
