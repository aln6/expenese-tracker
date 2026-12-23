# PaisaEvide? Mascot — Animation & Morph Contracts

**Source of Truth:** `scripts/blender/build_mascot.py`  
**Runtime Consumer:** `src/features/mascot/UncleModel.jsx` & `src/features/mascot/MascotStage.jsx`

## Armature & Coordinate System
- Rig name: `MascotRig` (`root`, `hips`, `spine`, `head`, `arm.R`, `hand.R`).
- Bone parenting uses `bpy.ops.object.parent_set(type="BONE", keep_transform=True)` (never manual `matrix_parent_inverse` without bone-tail compensation), with `arm_R` parented to `arm.R` and `hand_R`/`chaya_glass`/`chaya_liquid` parented to `hand.R`.
- NLA strips use `strip.extrapolation = "NOTHING"`, exported `+Y Up` (`export_yup=True`) at frame `0` in a neutral centered rest pose (`X=[-0.331, +0.352]`, `Z=[0.000, +1.638]`).
- `UncleModel.jsx` rotates `model.rotation.y = Math.PI` to face the camera (`FOV = 34`, `position = (0, 0.86, 3.15)`, `lookAt = (0, 0.82, 0)`).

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
