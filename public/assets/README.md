# Assets — realistic top-down look (Dream League style)

Drop your files in this folder (`public/assets/`). The game loads them
automatically and falls back to the built-in pixel art if a file is missing,
so nothing breaks while you prepare them.

---

## 1) Pitch — `pitch.png`  (biggest visual win, send this first)

A single image of the **whole football field**, top-down (straight above or a
slight tilt), grass + white lines baked in.

- **File:** `public/assets/pitch.png` (or `.jpg`)
- **Aspect:** wide, ~16:9 to 2:1
- **Recommended size:** `2048 × 1152` or `2048 × 1024`
- The field should fill the image edge to edge (we stretch it onto the ground).
- Goals are drawn by the engine on top, so you don't need to include 3D goals.

As soon as `pitch.png` exists, the flat green field is replaced by your image.

---

## 2) Players — `players.png` + `players.json`

A **sprite sheet**: a grid of frames of ONE player, drawn from the same
broadcast 3/4 top-down angle, **facing RIGHT**, on a **transparent background**.
The engine mirrors it for players facing left.

- **File:** `public/assets/players.png` (transparent PNG)
- **Layout:** uniform cells in a grid, left→right then top→bottom (row-major).
- **Recommended cell:** `128 × 192` (taller than wide — a standing player).

### Frames the game uses
Map each game state to a frame index in `players.json`. Minimum useful set is
`idle`, `run0`, `run1`, `shoot`. The rest can reuse those indices.

| state       | when it shows                  |
|-------------|--------------------------------|
| `idle`      | standing / off the ball        |
| `run0`/`run1` | carrying the ball (alternates) |
| `dribble0`/`dribble1` | beating a defender     |
| `shoot`     | shooting                       |
| `celebrate` | after scoring                  |
| `fall`      | beaten defender                |

### Team colours — pick ONE
- **Recommended (1 sheet for all 16 teams):** draw the kit **white/light grey**
  and set `"tint": true`. The engine multiplies each team's real colour over it.
- **Single kit:** set `"tint": false` — every player wears the sheet's kit.

### Setup
1. Save your sheet as `players.png`.
2. Copy `players.example.json` → `players.json` and edit `cols`, `rows`,
   `frameW`, `frameH`, and the `frames` indices to match your sheet.
3. Tune `scale` (1.0 = default size) if players look too big/small.

> Until `players.json` exists, the game uses the built-in pixel players.

---

## Optional extras (nice to have)
- `ball.png` — top-down ball (not required; engine draws one).
- Send a **separate goalkeeper** frame if you want; tell me and I'll wire it.

Send the files (or a link) and I'll confirm the manifest values match your
exact sheet layout.
