---
name: paisaevide-mascot
description: >-
  Maintain the PaisaEvide? Malayali mascot Thankan Chettan (തങ്കൻ ചേട്ടൻ): the 3D model
  (public/models/thankan-chettan.glb, build_mascot_v2.py, rig_mascot_v2.py), its Three.js runtime
  (mascotEngine.js, UncleModel.jsx, useMascotAnimator.js, MascotStage.jsx, SpeechBubble.jsx),
  and Malayalam/Manglish dialogue.
---

# PaisaEvide? Mascot Maintenance Skill

Use this skill whenever working on:
- **Thankan Chettan (തങ്കൻ ചേട്ടൻ)** — 3D mascot: `public/models/thankan-chettan.glb`, `mascotEngine.js`, `loadMascot.js`, `UncleModel.jsx`, `SpeechBubble.jsx`, `useMascotAnimator.js`, and `MascotStage.jsx`.
- Mascot mood states, context-aware dialogue engine, and Manglish/polite templates (`src/features/mascot/utils/dialogueContext.js`, `src/features/mascot/constants/dialogueTemplates.js`, `src/features/mascot/utils/dialogueEngine.js`, `src/features/mascot/sarcasmLines.js`, `src/features/mascot/useSarcasmMode.js`, `src/features/mascot/utils/mascotMood.js`).
- Blender pipeline (`scripts/blender/build_mascot_v2.py`, `scripts/blender/rig_mascot_v2.py`, `scripts/verify-glb.mjs`). The earlier model (`build_mascot.py`, `npm run mascot:build`, `paisaevide-uncle.glb`) is no longer loaded by the app.

## Supporting References

Read these files inside this skill before modifying character assets or runtime animation code:
- [Character Identity](./references/CHARACTER.md)
- [Animation & Morph Contracts](./references/ANIMATIONS.md)
- [Three.js & Mobile Performance Rules](./references/PERFORMANCE.md)

## Core Rules

1. **Preserve Character Identity**: Treat `references/character-sheet.png`, `references/character-expression.png`, and `public/models/thankan-chettan.glb` as the approved visual baseline. Never redesign or replace the Malayali uncle mascot without explicit user approval.
2. **Blender Source of Truth**: Keep `scripts/blender/build_mascot_v2.py` and `rig_mascot_v2.py` as the reproducible source of truth for geometry changes. Never manually patch `.glb` binaries without updating the script.
3. **Do Not Regenerate Unnecessarily**: If a task only involves React integration, Three.js performance, or code restructuring, do **not** regenerate the GLB.
4. **Use `img2threejs` Only When Explicitly Needed**: Only invoke `img2threejs` when reconstructing new 3D props/characters or when procedural geometry reconstruction is explicitly requested. Do not force PaisaEvide? to migrate from GLB-based rendering to procedural TypeScript geometry.
5. **Preserve Animation & Morph Contracts**: Never rename or remove animation clips (`enter_right`, `idle_chaya`, `react_judging`, `react_shocked`, `react_saved`, `sip_chaya`, `walk`) or morph targets (`mood_payday`, `mood_judging`, `mood_shocked`, `mood_saved`, `blink`) without updating and verifying every dependent reference.

## Verification Checklist

Before declaring any character-related change complete:
1. Run `npm run build` and confirm zero errors.
2. Run `npm run mascot:verify` and compare GLB size (`<= 2 MB`, baseline `1901.1 KB`), mesh count (`15`), animation count (`7`), and morph target count (`5`) against baseline.
3. Verify animation playback and morph compatibility in a real browser when available (capture before/after screenshots for visual changes on mobile and desktop).
4. Explicitly report any verification step that could not be performed.
