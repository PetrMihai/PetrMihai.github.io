/**
 * Refreshes the committed fallback for the Daily Brain Brief miniature.
 * Usage: npm run snapshot:brief
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fetchEditions, type BriefSnapshot } from '../src/lib/brief-feed.ts';

const out = fileURLToPath(new URL('../src/data/brief-snapshot.json', import.meta.url));
const editions = await fetchEditions(20_000);
const snapshot: BriefSnapshot = { fetchedAt: new Date().toISOString(), editions: editions.slice(0, 3) };
writeFileSync(out, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`Saved ${snapshot.editions.length} editions (latest ${snapshot.editions[0]?.date}) to src/data/brief-snapshot.json`);
