// Verify every item name in the recipe data exists in the GE mapping.
// Usage: npx vite-node scripts/check-names.ts

import { ALL_RECIPES } from '../src/data';
import { fetchMapping } from '../src/lib/prices';

const nameToId = await fetchMapping();

const names = new Set<string>();
for (const r of ALL_RECIPES) {
  for (const stack of [...r.inputs, ...r.outputs]) names.add(stack.item);
}

const missing = [...names].filter(n => !nameToId.has(n)).sort();
if (missing.length === 0) {
  console.log(`All ${names.size} item names found in GE mapping.`);
} else {
  console.log(`${missing.length} names NOT in GE mapping:`);
  for (const n of missing) console.log(`  - ${n}`);
  process.exitCode = 1;
}
