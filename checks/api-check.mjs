// Check that ../index.html runs on three.js r170 as pinned. It reads the page and the vendored r170 build:
// 1. The import map pins three@0.170.0 for both "three" and "three/addons/", and no other three.js version.
// 2. The vendored file is r170 (REVISION '170').
// 3. Every THREE.<name> the page uses is a real r170 export (catches APIs removed since r160, such as sRGBEncoding).
// 4. MediaPipe Tasks Vision (hand tracking) is pinned to one exact version, MP_VERSION, and only loaded by URL from
//    jsDelivr; the hand model comes from Google's mediapipe-models storage.
// Usage: node api-check.mjs            (checks the page; needs checks/vendor/three.module.js, see AGENTS.md)
//        control: node control-api.mjs (same check with a removed API added to the page; must fail)
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const pageSource = () => readFileSync(here('../index.html'), 'utf8');

const vendor = here('./vendor/three.module.js');
assert.ok(existsSync(vendor), 'checks/vendor/three.module.js is missing; fetch it first (see AGENTS.md)');
const THREE = await import(pathToFileURL(vendor).href);

export function check(src) {
  assert.equal(THREE.REVISION, '170', `vendor file is r${THREE.REVISION}, expected r170`);
  const map = src.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(map, 'import map not found in index.html');
  const imports = JSON.parse(map[1]).imports;
  assert.equal(imports.three, 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'import map "three" entry');
  assert.equal(imports['three/addons/'], 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/', 'import map "three/addons/" entry');
  const versions = new Set([...src.matchAll(/three@([\w.-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...versions], ['0.170.0'], `page mentions three.js versions ${[...versions].join(', ')}`);

  const used = [...new Set([...src.matchAll(/\bTHREE\.([A-Za-z_]\w*)/g)].map((m) => m[1]))].sort();
  assert.ok(used.length > 0, 'no THREE.* use found in index.html');
  const missing = used.filter((name) => THREE[name] === undefined);
  assert.deepEqual(missing, [], `not in three.js r170: ${missing.join(', ')}`);

  const mp = src.match(/const MP_VERSION = '(\d+\.\d+\.\d+)';/);
  assert.ok(mp, 'MP_VERSION is not an exact x.y.z version');
  assert.ok(src.includes('const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;'), 'MediaPipe is not loaded from jsDelivr at MP_VERSION');
  const other = [...src.matchAll(/tasks-vision@([^/`'"\s]+)/g)].map((m) => m[1]).filter((v) => v !== '${MP_VERSION}');
  assert.deepEqual(other, [], `page names other MediaPipe versions: ${other.join(', ')}`);
  assert.ok(/const HAND_MODEL = 'https:\/\/storage\.googleapis\.com\/mediapipe-models\/hand_landmarker\//.test(src), 'hand model URL is not the official one');
  return { used, mp: mp[1] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { used, mp } = check(pageSource());
  console.log(`import map pins three@0.170.0; vendor REVISION ${THREE.REVISION}; MediaPipe tasks-vision pinned at ${mp}`);
  console.log(`${used.length} THREE.* names used by the page, all exported by r170: ${used.join(' ')}`);
}
