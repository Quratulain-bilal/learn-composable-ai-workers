/**
 * Step 14 compare runner (lightweight).
 * Runs the drill/port checks summary and points to compare.md.
 * For full suite comparison run: npm test && npm run evals
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const md = readFileSync(resolve(import.meta.dirname, 'compare.md'), 'utf8');
console.log(md);
console.log('\n[compare] For live numbers: run canary with evals/online sampling and record cost/latency per run.');
