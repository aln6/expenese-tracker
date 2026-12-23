# PaisaEvide? Mascot Reference Assets

Drop your 2D character reference sheets in this folder (`public/references/`) to guide proportions, clothing details, and facial expressions when iterating on the 3D mascot in Blender.

## Reference Files

- **`character-sheet.png`**: 3-view character turnaround (Front, Side, Back) showing the ~1.7m stylized proportions, grounded sandals, Kerala mundu with horizontal hem + vertical fold stripes, half-sleeve shirt with pocket trim + clipped pen, round glasses, handlebar mustache, and hair with grey temples.
- **`character-expression.png`**: 4-mood expression sheet (`PAYDAY`, `JUDGING`, `SHOCKED`, `SAVED`) plus prop close-ups (fluted chaya glass, leather sandals, round glasses + pen, and folded mundu) matching the head/face shape keys:
  - `mood_payday` — cheerful smile, relaxed raised brows
  - `mood_judging` — furrowed skeptical brows, pursed mouth
  - `mood_shocked` — wide eyes, high brows, open mouth
  - `mood_saved` — relieved smile, soft upturned brows

## Brand Palette

| Element | Hex |
| :--- | :--- |
| Off-white shirt & mundu fabric | `#F4F1EC` |
| Deep Crimson trim & border | `#9E1B08` |
| Burnt Orange trim & border | `#E05319` |
| Ink / glasses frames / clipped pen | `#111111` |

## Building & Verifying the GLB

1. **Blender Path**: On this workstation, Blender is installed at `D:\Game\Blender\blender.exe`. `npm run mascot:build` uses `scripts/run-blender.mjs`, which automatically checks `BLENDER_PATH`, `blender` on `PATH`, and `D:\Game\Blender\blender.exe`—no full-path override needed.
2. Build `public/models/paisaevide-uncle.glb`:
   ```bash
   npm run mascot:build
   ```
   To enable Draco mesh compression:
   ```bash
   npm run mascot:build -- --draco
   ```
3. Inspect the exported GLB's mesh count, animations, morph targets, and file size (keep under **~2 MB** for fast mobile/Vercel delivery):
   ```bash
   npm run mascot:verify
   ```
