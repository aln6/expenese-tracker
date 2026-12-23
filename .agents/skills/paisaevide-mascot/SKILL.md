---
name: paisaevide-mascot
description: >-
  Maintain the PaisaEvide? 3D Malayali uncle mascot (public/models/paisaevide-uncle.glb),
  Blender generation script (scripts/blender/build_mascot.py), Three.js rendering
  (UncleModel.jsx, MascotStage.jsx), animations, morph targets, and Malayalam/Manglish dialogue.
---

# PaisaEvide? Mascot Maintenance Skill

Use this skill whenever working on:
- The PaisaEvide? mascot's appearance, geometry, materials, or lighting.
- Blender model generation (`scripts/blender/build_mascot.py`, `scripts/run-blender.mjs`, `scripts/verify-glb.mjs`).
- GLB assets (`public/models/paisaevide-uncle.glb`).
- Three.js rendering, `GLTFLoader`, `AnimationMixer`, morph targets, or WebGL fallback (`src/features/mascot/UncleModel.jsx`, `src/features/mascot/MascotStage.jsx`).
- Mascot mood states, facial expressions, and Manglish/polite dialogue (`src/features/mascot/sarcasmLines.js`, `src/features/mascot/useSarcasmMode.js`).

## Supporting References

Read these files inside this skill before modifying character assets or runtime animation code:
- [Character Identity](./references/CHARACTER.md)
- [Animation & Morph Contracts](./references/ANIMATIONS.md)
- [Three.js & Mobile Performance Rules](./references/PERFORMANCE.md)

## Core Rules

1. **Preserve Character Identity**: Treat `references/character-sheet.png`, `references/character-expression.png`, and `public/models/paisaevide-uncle.glb` as the approved visual baseline. Never redesign or replace the Malayali uncle mascot without explicit user approval.
2. **Blender Source of Truth**: Keep `scripts/blender/build_mascot.py` as the reproducible source of truth for geometry changes. Never manually patch `.glb` binaries without updating the script.
3. **Do Not Regenerate Unnecessarily**: If a task only involves React integration, Three.js performance, or code restructuring, do **not** regenerate the GLB.
4. **Use `img2threejs` Only When Explicitly Needed**: Only invoke `img2threejs` when reconstructing new 3D props/characters or when procedural geometry reconstruction is explicitly requested. Do not force PaisaEvide? to migrate from GLB-based rendering to procedural TypeScript geometry.
5. **Preserve Animation & Morph Contracts**: Never rename or remove animation clips (`enter_right`, `idle_chaya`, `react_judging`, `react_shocked`, `react_saved`) or morph targets (`mood_payday`, `mood_judging`, `mood_shocked`, `mood_saved`, `blink`) without updating and verifying every dependent reference.

## Verification Checklist

Before declaring any character-related change complete:
1. Run `npm run build` and confirm zero errors.
2. Run `npm run mascot:verify` and compare GLB size (`<= 2 MB`, baseline `405.2 KB`), mesh count (`47`), animation count (`5`), and morph target count (`5`) against baseline.
3. Verify animation playback and morph compatibility in a real browser when available (capture before/after screenshots for visual changes on mobile and desktop).
4. Explicitly report any verification step that could not be performed.
