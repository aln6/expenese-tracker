# PaisaEvide? Mascot — Three.js & Mobile Performance Rules

1. **Single WebGL Context**: Keep at most one active `WebGLRenderer` for the mascot; never spawn multiple canvases for the same character.
2. **Pixel Ratio Cap**: Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))` to protect mobile GPU fill-rate.
3. **Full Resource Disposal**: On unmount, stop `AnimationMixer` actions, cancel `requestAnimationFrame`, traverse `gltf.scene` to dispose geometries, materials, and textures, and call `renderer.dispose()`.
4. **WebGL Context Loss & Fallback**: Handle `webglcontextlost` / `webglcontextrestored` and retain the 2D fallback UI (`UncleModel.jsx`) when WebGL initialization or GLB loading fails.
5. **Visibility & Reduced Motion**: Pause or throttle `requestAnimationFrame` when `document.hidden` is true, and respect `prefers-reduced-motion` when optimizing runtime motion.
6. **Lazy Loading**: Prefer `React.lazy` + `Suspense` for `UncleModel.jsx` (and/or Vite chunk splitting for `three`) in future optimization phases so the initial mobile bundle stays lean.
7. **GLB Size Budget**: Keep `public/models/paisaevide-uncle.glb` under **2 MB** (`npm run mascot:verify`; current baseline `460.3 KB`, `50` meshes, `5` animations, `5` morph targets).
8. **Blender CLI Path**: `npm run mascot:build` runs `scripts/run-blender.mjs`, which checks `BLENDER_PATH`, `blender` on `PATH`, and `D:\Game\Blender\blender.exe`.
