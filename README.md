# ThreeJSASCIIGestureSwarm

**Live demo:** https://gestureswarm-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A swarm of a thousand glowing darts, drawn in coloured ASCII letters and rendered live with three.js. Lead it with your hand in front of the camera, or with the mouse, and change its shape with a gesture: a flowing stream, a rain of swords under a golden ring, a burst, or a spinning ball.

ThreeJSASCIIGestureSwarm is a single-page WebGL piece. Green and gold darts fly over a night sky as one swarm. Switch on the camera and the page follows your hand: hold it flat and sweep, and the swarm streams after it; make the rock sign and the darts turn into swords that rain down under a golden halo; open your hand wide and the swarm bursts into a ring; close your fist and it pulls into a tight ball spinning around it. Without a camera the mouse leads the swarm, keys 1 to 4 pick the shape and a click makes it burst. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIIGestureSwarm screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIIGestureSwarm screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIIGestureSwarm screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIIGestureSwarm screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIIGestureSwarm screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky is painted by one small shader into an off-screen image with two by three and a half texels per character cell. The stars, the darts, the swords and the ring are drawn over it as points, and where two darts cross the brighter one wins. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. The swarm comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIIGestureSwarmTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIIGestureSwarmTerminal), so both show the same swarm. Hand tracking uses MediaPipe's hand landmark model, which runs in the browser. There is no model file in the repository, no npm install and no build step.

## Features

- **Swarm** (flat hand, or `1`): the darts stream along the path your hand took over the last three seconds, rippling like a flock of starlings. Sweep your hand and the swarm stretches out behind it.
- **Sword rain** (rock sign: index and little finger up, or `2`): every dart becomes a small sword with a guard and a pommel. The swords fly up, then rain down in columns at different depths, under a double golden ring that floats above them.
- **Burst** (open, spread palm, or `3`): the swarm is thrown outward and settles into a hollow ring around your hand, every dart pointing out like the rays of a dandelion.
- **Vortex ball** (fist, or `4`): the darts close into a tight ball around your hand, each one circling on its own tilted orbit.
- **Tour** (`0` or `T`): with no input the swarm changes shape by itself every 9 seconds, and the hand point drifts in a slow figure across the sky. Picking a shape ends the tour.
- **Hand tracking**: press **Use camera** (or `C`). The page asks for the camera, loads the hand model and shows a small mirrored preview with the 21 tracked points and the gesture it sees. A gesture has to hold for five frames before the shape changes, so passing shapes do not flicker. The camera never starts by itself, and the video stays in your browser: nothing is uploaded or recorded.
- **Mouse**: move it to lead the swarm; click to burst the swarm at that spot.
- Darts have depth: far ones are smaller, dimmer and closer to the middle. Each dart has a white-hot head and a fading tail and points the way it flies.
- The current shape and its gesture are shown at the bottom of the screen.
- A status line such as `gesture swarm · sword rain · tour, next in 6 s · 1000 darts`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Formation**, **Hand tracking**, **Cell size** and **Capture**.
- Keyboard shortcuts: `1`-`4` formation, `0` or `T` tour, `C` camera, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?form=rain` (or `tour`, `swarm`, `burst`, `ball`).
- Clear messages when the camera is blocked, missing or cannot start, or when the hand model cannot load.
- Reduced-motion support: with `prefers-reduced-motion`, the swarm starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIIGestureSwarm.git
cd ThreeJSASCIIGestureSwarm
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js, MediaPipe and the fonts load from a CDN. The camera works on `https://` pages and on `localhost` / `127.0.0.1`; browsers block it on plain `http://` addresses elsewhere.

## How It Works

- **Two passes.** The scene renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **Springs.** Each of the 1000 darts is pulled toward a target by a spring with damping. The shape decides the target: a point on the hand's recent path plus the dart's own offset and a ripple (swarm), its own column with a steady fall (sword rain), a point on a hollow ring around the hand (burst), or a point on its own tilted orbit around the hand (vortex ball). Long frames are split into steps of at most 1/30 s so the springs stay steady.
- **Depth.** Every dart has a depth z and is drawn at scale 80 / (80 + z) around the middle of the view, so the sword rain and the ball read in depth.
- **Points.** Back to front: stars, then the darts, swords and the ring (drawn with a max blend, so the brightest colour wins where they overlap), then a soft additive glow around one dart in eight, the ring and the flash of a burst.
- **Gestures.** MediaPipe Tasks Vision (pinned to version 1.2.3) finds 21 points on the hand in each video frame, on the GPU where it can. A finger counts as out when its tip is farther from the wrist than its middle joint. Index and little finger out with the middle two folded is the rock sign; no fingers out is a fist; all four out is an open palm when the fingertips are spread wider than the palm is long, and a flat hand otherwise. The middle of the palm, mirrored, becomes the hand point.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same swarm every time.** All placement and every random choice use a seeded generator (mulberry32), so the swarm starts the same on every load and matches the terminal version.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 1.2.3 (Apache 2.0) for hand tracking, loaded from jsDelivr only when the camera is switched on, with Google's hand landmark model
- WebGL 2 and GLSL ES 3.00
- `getUserMedia` for the camera and `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://gestureswarm-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers, and allows the camera for this site only. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `gestureswarm`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
