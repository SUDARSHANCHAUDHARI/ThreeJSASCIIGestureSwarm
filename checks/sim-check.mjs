// Known-answer check for the gesture swarm simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two swarms built from the same seed are identical after 20 s.
// 2. Swarm: with the hand held still the darts gather round it (mean distance under 9 units); when the hand sweeps
//    across the view the swarm streams out along its path: the front of the stream is more than 12 units ahead of the back.
// 3. Sword rain: the swords first fly up (mean upward speed above 10), then hang in their columns (x and z within
//    1 unit for 90 % of them), fall (downward speed above 3) and point straight down; the gold ring fades in.
//    A sword that falls out of view comes back at the top, so none is ever below -0.3 of the view's height.
// 4. Burst: every dart is thrown out (mean speed above 15 after 0.2 s), then they settle into a hollow shell between
//    0.4 and 1.12 × BURST_R from the hand, and 95 % point outward along their own direction.
// 5. Vortex ball: the darts close into a ball within 1.25 × BALL_R of the hand and keep circling it (mean speed
//    above 10, moving along their orbits).
// 6. Tour: it starts as a swarm and changes shape every TOUR_EVERY s: sword rain, burst, vortex ball, swarm again.
//    A chosen shape ends the tour and stays; 'tour' starts it again; an unknown shape is ignored. A click bursts the
//    swarm at the click and moves the hand there; after HAND_IDLE s with no hand the hand drifts away on its own.
// 7. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers;
//    the status line reads like "gesture swarm · swarm · tour, next in 9 s · 1000 darts".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with a chosen shape that does not end the tour; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'setForm', 'setHand', 'poke', 'emitStatic', 'emitDynamic', 'statusText',
               'FORMS', 'N_DARTS', 'N_STARS', 'BURST_R', 'BALL_R', 'TOUR_EVERY', 'HAND_IDLE', 'WORLD_H'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { if (each) each(sim, i); S.stepSim(sim, 1 / 30); }
};
const ASPECT = 16 / 9;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const share = (a, f) => a.filter(f).length / a.length;
const speed = (d) => Math.hypot(d.v[0], d.v[1], d.v[2]);
const fromHand = (sim, d) => Math.hypot(d.p[0] - sim.hand[0], d.p[1] - sim.hand[1], d.p[2]);

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  for (const d of [d1, d2]) { run(S, d, 4); S.poke(d, 40, 25); run(S, d, 6); S.setForm(d, 'rain'); run(S, d, 10); }
  const snap = (d) => [d.form, d.tour, d.hand, d.trail, d.halo, d.flash, d.darts.map((x) => [x.p, x.v, x.o, x.th])];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different swarms');
  assert.equal(d1.darts.length, S.N_DARTS);

  // 2. swarm: gathers round a still hand, streams behind a moving one
  const w = S.makeSim(ASPECT, 1, 'swarm');
  run(S, w, 8, (s) => S.setHand(s, 50, 30));
  const near = mean(w.darts.map((d) => Math.hypot(d.p[0] - 50, d.p[1] - 30)));
  assert.ok(near < 9, `the swarm is ${near.toFixed(2)} units from a still hand on average`);
  run(S, w, 1.6, (s, i) => S.setHand(s, 50 + 45 * i / 48, 30));
  const head = mean(w.darts.filter((d) => d.lag < 0.2).map((d) => d.p[0]));
  const tail = mean(w.darts.filter((d) => d.lag > 0.8).map((d) => d.p[0]));
  assert.ok(head - tail > 12, `the swarm did not stream along the hand's path (front ${head.toFixed(2)}, back ${tail.toFixed(2)})`);
  assert.ok(mean(w.darts.map((d) => d.v[0])) > 5, 'the swarm did not fly after the sweeping hand');

  // 3. sword rain
  const rn = S.makeSim(ASPECT, 1, 'swarm');
  run(S, rn, 3);
  assert.equal(S.setForm(rn, 'rain'), true);
  run(S, rn, 0.3);
  const up = mean(rn.darts.map((d) => d.v[1]));
  assert.ok(up > 10, `the swords did not fly up first (mean upward speed ${up.toFixed(2)})`);
  let lowest = Infinity;
  run(S, rn, 8, (s) => { for (const d of s.darts) lowest = Math.min(lowest, d.p[1]); });
  assert.ok(lowest >= -0.3 * S.WORLD_H - 1, `a sword fell to ${lowest.toFixed(2)} without coming back at the top`);
  const inCol = share(rn.darts, (d) => Math.abs(d.p[0] - d.colX) < 1 && Math.abs(d.p[2] - d.colZ) < 1);
  assert.ok(inCol > 0.9, `only ${(inCol * 100).toFixed(1)} % of the swords are in their columns`);
  const falling = share(rn.darts, (d) => d.v[1] < -3 && d.o[1] < -0.95);
  assert.ok(falling > 0.9, `only ${(falling * 100).toFixed(1)} % of the swords fall pointing down`);
  assert.ok(rn.halo > 0.95, `the ring only reached ${rn.halo.toFixed(3)}`);

  // 4. burst
  const b = S.makeSim(ASPECT, 1, 'ball');
  run(S, b, 3, (s) => S.setHand(s, 53, 30));
  S.setHand(b, 53, 30);
  assert.equal(S.setForm(b, 'burst'), true);
  assert.equal(b.flash, 1);
  run(S, b, 0.2, (s) => S.setHand(s, 53, 30));
  const thrown = mean(b.darts.map(speed));
  assert.ok(thrown > 15, `the burst threw the darts out at only ${thrown.toFixed(2)} units/s`);
  run(S, b, 3, (s) => S.setHand(s, 53, 30));
  const rad = b.darts.map((d) => fromHand(b, d));
  assert.ok(Math.min(...rad) > 0.4 * S.BURST_R, `the burst is not hollow: a dart ${Math.min(...rad).toFixed(2)} from the hand`);
  assert.ok(Math.max(...rad) < 1.12 * S.BURST_R, `a dart flew ${Math.max(...rad).toFixed(2)} from the hand`);
  const outward = share(b.darts, (d) => d.o[0] * d.dir[0] + d.o[1] * d.dir[1] + d.o[2] * d.dir[2] > 0.9);
  assert.ok(outward > 0.95, `only ${(outward * 100).toFixed(1)} % of the burst points outward`);
  assert.ok(b.flash === 0, 'the burst flash did not fade');

  // 5. vortex ball
  const v = S.makeSim(ASPECT, 1, 'burst');
  S.setForm(v, 'ball');
  run(S, v, 3, (s) => S.setHand(s, 60, 25));
  const far = Math.max(...v.darts.map((d) => fromHand(v, d)));
  assert.ok(far < 1.25 * S.BALL_R, `a dart is ${far.toFixed(2)} from the hand in the ball`);
  const spin = mean(v.darts.map(speed));
  assert.ok(spin > 10, `the ball spins at only ${spin.toFixed(2)} units/s`);
  const along = share(v.darts, (d) => d.v[0] * d.o[0] + d.v[1] * d.o[1] + d.v[2] * d.o[2] > 0);
  assert.ok(along > 0.95, `only ${(along * 100).toFixed(1)} % of the ball's darts point the way they move`);

  // 6. tour, chosen shapes, clicks and the idle hand
  const t = S.makeSim(ASPECT, 1);
  assert.equal(t.tour, true);
  assert.equal(t.form, 'swarm');
  const seen = [];
  run(S, t, 0.1);
  for (let k = 1; k <= 4; k++) { run(S, t, S.TOUR_EVERY); seen.push(t.form); }
  assert.deepEqual(seen, ['rain', 'burst', 'ball', 'swarm'], `the tour went ${seen.join(', ')}`);
  assert.equal(S.setForm(t, 'ball'), true);
  assert.equal(t.tour, false);
  run(S, t, 2 * S.TOUR_EVERY + 1);
  assert.equal(t.form, 'ball', 'a chosen shape did not stay');
  assert.equal(S.setForm(t, 'hail'), false);
  assert.equal(t.form, 'ball', 'an unknown shape was accepted');
  assert.equal(S.setForm(t, 'tour'), true);
  assert.equal(t.tour, true);
  run(S, t, S.TOUR_EVERY + 0.1);
  assert.equal(t.form, 'swarm', 'the tour did not start again from the current shape');
  assert.equal(S.poke(t, 10, 20), 'burst');
  assert.deepEqual([t.hand[0], t.hand[1], t.form, t.tour, t.flash], [10, 20, 'burst', false, 1]);
  run(S, t, S.HAND_IDLE - 0.5);
  assert.ok(Math.hypot(t.hand[0] - 10, t.hand[1] - 20) < 1e-9, 'the hand moved before it went idle');
  run(S, t, 5);
  assert.ok(Math.hypot(t.hand[0] - 10, t.hand[1] - 20) > 5, 'an idle hand did not drift on its own');

  // 7. drawing and status
  const max = layerMax();
  const ok = (x, y, r, g, bl, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl + size), 'a point is not finite');
  const stat = [0, 0, 0];
  S.emitStatic(t, (x, y, r, g, bl, size, layer) => { stat[layer]++; ok(x, y, r, g, bl, size); });
  assert.deepEqual(stat, [S.N_STARS, 0, 0], `static layers drew ${stat}`);
  for (const form of ['swarm', 'rain', 'burst', 'ball']) {
    const s7 = S.makeSim(ASPECT, 1, form);
    let worst = [0, 0, 0];
    run(S, s7, 6, (s, i) => {
      if (i % 15) return;
      const dyn = [0, 0, 0];
      S.emitDynamic(s, (x, y, r, g, bl, size, layer) => { dyn[layer]++; ok(x, y, r, g, bl, size); });
      worst = worst.map((n, k) => Math.max(n, dyn[k]));
    });
    assert.ok(worst[1] > 4000 && worst[2] >= S.N_DARTS / 8, `${form} drew too little: ${worst}`);
    for (let i = 0; i < 3; i++) {
      assert.ok(stat[i] + worst[i] <= max[i], `${form}: layer ${i} needs ${stat[i] + worst[i]} points but LAYER_MAX holds ${max[i]}`);
    }
  }
  assert.equal(S.statusText(S.makeSim(ASPECT, 1)), 'gesture swarm · swarm · tour, next in 9 s · 1000 darts');
  assert.equal(S.statusText(S.makeSim(ASPECT, 1, 'rain')), 'gesture swarm · sword rain · hand control · 1000 darts');
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, swarm gathers and streams, sword rain, hollow burst, vortex ball, tour and clicks, drawing and status');
}
