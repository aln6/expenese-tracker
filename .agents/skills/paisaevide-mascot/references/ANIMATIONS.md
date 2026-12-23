# PaisaEvide? Mascot — Animation & Morph Contracts

**Source of Truth:** `scripts/blender/build_mascot.py`  
**Runtime Consumer:** `src/features/mascot/UncleModel.jsx` & `src/features/mascot/MascotStage.jsx`

## Armature & Coordinate System
- Rig name: `MascotRig` (`root`, `hips`, `spine`, `head`, `arm.R`, `hand.R`).
- Exported `+Y Up` (`export_yup=True`). `UncleModel.jsx` rotates `model.rotation.y = Math.PI` to face the camera.

## NLA Animation Clips (5)

| Clip Name | Frame Range (24 fps) | Loop Behavior | Purpose |
| :--- | :--- | :--- | :--- |
| `enter_right` | `1–24` (`1.0s`) | `LoopOnce`, clamped | Step-in from right (`X: +0.85m → 0.0m`), crossfades to `idle_chaya` (`0.35s`) |
| `idle_chaya` | `1–48` (`2.0s`) | `LoopRepeat` | Subtle breathing + chaya sip loop |
| `react_judging` | `1–28` (`1.17s`) | `LoopOnce`, clamped | Skeptical head tilt; crossfades back to `idle_chaya` |
| `react_shocked` | `1–22` (`0.92s`) | `LoopOnce`, clamped | Recoil back + surprise; crossfades back to `idle_chaya` |
| `react_saved` | `1–28` (`1.17s`) | `LoopOnce`, clamped | Relaxed nod; crossfades back to `idle_chaya` |

## Morph Targets / Shape Keys (5 + `Basis`)

| Morph Target | Trigger Condition (`deriveMascotMood`) | Reaction Clip |
| :--- | :--- | :--- |
| `mood_payday` | `totalSpent === 0` (and not over budget) | `react_saved` |
| `mood_saved` | `0 < percentSpent < 55` and not over budget | `react_saved` |
| `mood_judging` | `percentSpent >= 55` and not over budget | `react_judging` |
| `mood_shocked` | `isOverBudget` (`moneyLeft < savingsTarget`) | `react_shocked` |
| `blink` | Automatic periodic pulse (~3.2–5.4s interval) | — |

## Lifecycle Rules
- Always remove `AnimationMixer` `'finished'` listeners cleanly before unmounting or switching clips.
- Never rename or delete any clip or morph target without updating `UncleModel.jsx`, `sarcasmLines.js`, and `scripts/verify-glb.mjs`.
