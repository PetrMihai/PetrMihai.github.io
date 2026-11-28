/**
 * The Daily Brain Brief editions shown in the tear-off calendar. Fetched from the
 * live RSS feed at build time, falling back to the committed snapshot when the
 * feed can't be reached (or when BRIEF_OFFLINE=1).
 */
import { fetchEditions, type BriefSnapshot, type Edition } from './brief-feed';
import snapshot from '../data/brief-snapshot.json';

export type { Edition };

export interface Brief {
  editions: Edition[];
  source: 'feed' | 'snapshot';
}

const SHOWN = 3;
let loading: Promise<Brief> | undefined;

export function getBrief(): Promise<Brief> {
  loading ??= load();
  return loading;
}

async function load(): Promise<Brief> {
  const fallback = (reason: string): Brief => {
    const saved = snapshot as BriefSnapshot;
    console.warn(`[brief] Using the saved snapshot from ${saved.fetchedAt} (${reason}).`);
    return { editions: saved.editions.slice(0, SHOWN), source: 'snapshot' };
  };
  if (process.env.BRIEF_OFFLINE === '1') return fallback('BRIEF_OFFLINE=1');
  try {
    const editions = await fetchEditions();
    console.info(`[brief] Fetched ${editions.length} editions from the feed, latest ${editions[0].date}.`);
    return { editions: editions.slice(0, SHOWN), source: 'feed' };
  } catch (error) {
    return fallback(error instanceof Error ? error.message : String(error));
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** "06:00", the UTC time the edition went out. */
export const editionTime = (e: Edition) => {
  const d = new Date(e.date);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};
