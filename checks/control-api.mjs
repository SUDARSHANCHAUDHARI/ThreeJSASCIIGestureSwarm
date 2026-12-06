// Control for api-check.mjs: the same check on the page with one API that three.js removed in r162 added
// (renderer.outputEncoding = THREE.sRGBEncoding, the pre-r152 colour setting). It must fail.
import { check, pageSource } from './api-check.mjs';

check(`${pageSource()}\nrenderer.outputEncoding = THREE.sRGBEncoding;\n`);
console.log('control passed: api-check cannot tell a removed three.js API');
