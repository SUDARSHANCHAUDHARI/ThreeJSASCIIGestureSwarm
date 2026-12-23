# ThreeJSASCIIGestureSwarm Repository Instructions

## Scope

ThreeJSASCIIGestureSwarm is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version), MediaPipe Tasks Vision 1.2.3 for hand tracking (loaded from jsDelivr by URL, pinned to an exact version, only after the user switches the camera on) with Google's hand landmark model, and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIIGestureSwarmTerminal/gesture_swarm.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across, `Wu` = 60 × aspect wide. Every dart also has a depth z between `Z_NEAR` = -20 and `Z_FAR` = 25 and is drawn at scale `FOCAL / (FOCAL + z)` (`FOCAL` = 80) around the middle of the view. A resize that changes the aspect starts the swarm again.
- `N_DARTS` = 1000 darts, each pulled toward a target by a damped spring; `stepSim` splits a frame into steps of at most 1/30 s. The four shapes (`FORMS`):
  - `swarm`: the target is a point on the hand's recent path (`trail`, `TRAIL_N` = 80 samples every `TRAIL_DT` = 0.04 s, picked by the dart's `lag`) plus its own offset, a ripple and value-noise turbulence. The dart points the way it flies.
  - `rain` (sword rain): each dart keeps its own column (`colX`, `colZ`) and falls at its own speed (`fall`, 6-16 units/s); on entering, every dart is thrown up first. A dart that falls below -0.3 of the view's height comes back at the top. Darts point straight down and are drawn as swords (blade, guard, grip, pommel) while `halo` > 0.5. The double gold ring floats at `HALO_Y` = 0.84 of the height and follows the hand a little.
  - `burst`: on entering, every dart is kicked outward along its own direction `dir` (`BURST_KICK` = 42), then settles on a hollow ring between 0.5 and 1 × `BURST_R` = 16 around the hand, pointing outward.
  - `ball` (vortex ball): each dart circles the hand on its own orbit (axis in any direction, radius about `BALL_R` = 8), pointing along the orbit.
- Tour: the swarm starts on a tour (`tour`), changing shape every `TOUR_EVERY` = 9 s in the order of `FORMS`. `setForm(sim, form)` with a shape ends the tour; `setForm(sim, 'tour')` starts it again; anything else is ignored and returns false. `poke(sim, x, y)` (a click) moves the hand there and bursts the swarm. `setHand(sim, x, y)` moves the hand; after `HAND_IDLE` = 3 s without it the hand drifts along `idlePath`.
- Hand tracking (outside the SIM block): the **Use camera** button or `C` asks for the camera, then loads `vision_bundle.mjs` and the wasm files from `MP_BASE` and the model from `HAND_MODEL`. Nothing loads or starts before that press. Each new video frame goes to `HandLandmarker.detectForVideo`; `classify(landmarks)` returns `rain` (index and little finger out, middle and ring folded), `ball` (no fingers out), `burst` (all four out and the index and little fingertips farther apart than 1.15 × the palm length) or `swarm` (all four out, held together), else null. A finger is out when its tip is more than 1.12 × as far from the wrist as its middle joint. A gesture must be seen for 5 frames in a row before it changes the shape. The mirrored palm centre, smoothed, is the hand point. Camera errors (blocked, missing, unsupported, model not loading) show a plain message in the panel. The video never leaves the browser.
- Rendering is two passes, like the other ASCII scenes. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the sky shader (deep navy, kept below the first glyph so no false horizon shows), then three point layers: 0 stars (static, `emitStatic`, uploaded once per layout), 1 darts, swords and the ring with a max blend (the brightest colour wins), 2 soft additive glow (one dart in eight, the ring, the burst flash). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `1`-`4` shape, `0` or `T` tour, `C` camera, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Mouse move leads the swarm; a click bursts it. Keys, gestures and the panel (Formation, Hand tracking, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `form` (`tour`, `swarm`, `rain`, `burst`, `ball`) picks the start.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel`, `.cam` and `.nogl` set `display`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__swarm` test hook (`state`, `sim`, `setForm`, `setHand`, `poke`, `grid`, `classify`, `drawAt`). `drawAt(t)` restarts the swarm with `state.form`, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- `_headers` allows the camera for this site only (`camera=(self)`); keep everything else off.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `gestureswarm`, localStorage key `gestureswarm-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciigestureswarm-check.mjs && node --check /tmp/asciigestureswarm-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, swarm gathers and streams, sword rain, hollow burst, vortex ball, tour and clicks, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with a chosen shape that does not end the tour
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170, MediaPipe pinned to one exact version
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Hand tracking needs a real camera and a person, so ask the owner to try the four gestures. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request, and never switch the camera on from automation.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
