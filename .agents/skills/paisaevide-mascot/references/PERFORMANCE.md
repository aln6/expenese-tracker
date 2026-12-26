# PaisaEvide? Mascot — Three.js & Mobile Performance Rules

1. **Single WebGL Context**: Keep at most one active `WebGLRenderer` for the mascot; never spawn multiple canvases for the same character.
2. **Pixel Ratio Cap**: Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))` to protect mobile GPU fill-rate.
3. **Resource Lifetime**: `mascotEngine.js` owns one renderer and model for the app's lifetime and lends its canvas to the visible host. Hosts must detach on unmount; the draw loop stops when none is attached.
4. **WebGL Context Loss & Fallback**: Redraw after `webglcontextrestored`. If WebGL or the GLB fails, the app must keep working with the speech bubble alone.
5. **Visibility & Reduced Motion**: Pause or throttle `requestAnimationFrame` when `document.hidden` is true, and respect `prefers-reduced-motion` when optimizing runtime motion.
6. **Lazy Loading**: Import Three.js only through `loadMascot.js` so it stays out of the main bundle.
7. **GLB Size Budget**: Keep `public/models/thankan-chettan.glb` under **2 MB** (`npm run mascot:verify`; current baseline `1901.1 KB`, `15` meshes, `7` animations, `5` morph targets).
8. **Blender CLI Path**: `D:\Game\Blender\blender.exe --background --python scripts/blender/<script>.py`; run `build_mascot_v2.py`, then `rig_mascot_v2.py`.
