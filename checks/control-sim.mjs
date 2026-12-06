// Control for sim-check.mjs: the same check on the page with a chosen shape that does not end the tour, so a key,
// gesture or click is undone at the next change of the tour. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('  sim.tour = false;\n', '');
if (broken === pageSim()) throw new Error('control could not find the line that ends the tour');
check(broken);
console.log('control passed: sim-check cannot tell a chosen shape that the tour overrides');
