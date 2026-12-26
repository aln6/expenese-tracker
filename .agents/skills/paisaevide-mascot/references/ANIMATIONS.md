# PaisaEvide? Mascot — Animation & Morph Contracts

**Source of Truth:** `scripts/blender/rig_mascot_v2.py`  
**Runtime Consumer:** `src/features/mascot/mascotEngine.js` & `src/features/mascot/UncleModel.jsx`

## Armature & Coordinate System
- Bones: `root`, `hips`, `spine`, `head`, `leg.L/R` (swing the mundu), `foot.L/R`, and per side `arm`, `elbow`, `forearm`, `hand`, two finger and two thumb bones. The chaya glass follows `hand.R`.
- The model already faces the camera in glTF (`+Z`); do not rotate it.
- Meshes need `frustumCulled = false`: skinned bounds go stale once he moves and small parts would vanish.

## NLA Animation Clips (7)

| Clip Name | Frame Range (24 fps) | Loop Behavior | Purpose |
| :--- | :--- | :--- | :--- |
| `enter_right` | `1–24` (`1.0s`) | `LoopOnce`, clamped | Short step-in from the right. Kept for the contract; the app uses `walk` instead |
| `idle_chaya` | `1–48` (`2.0s`) | `LoopRepeat` | Subtle breathing + chaya sip loop |
| `walk` | `1–21` (`0.83s`) | `LoopRepeat` | In-place walk facing forward. `mascotEngine.js` turns him left and slides him in from the right edge of the window, then he faces front and the dialogue opens |
| `sip_chaya` | `1–52` (`2.13s`) | `LoopOnce`, clamped | Drinks from the glass (every 20–35s in calm moods) |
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
- Never rename or delete any clip or morph target without updating `mascotEngine.js`, `UncleModel.jsx`, `sarcasmLines.js`, and `scripts/verify-glb.mjs`.
