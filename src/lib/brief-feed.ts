/**
 * Reads the Daily Brain Brief RSS feed. Kept free of Astro imports so the
 * snapshot script (scripts/snapshot-brief.ts) can run it directly with Node.
 */
import { XMLParser } from 'fast-xml-parser';

export const BRIEF_FEED = 'https://zealous-pebble-011362003.5.azurestaticapps.net/rss.xml';

export interface Edition {
  title: string;
  /** ISO 8601, UTC */
  date: string;
  link: string;
  summary: string;
}

export interface BriefSnapshot {
  fetchedAt: string;
  editions: Edition[];
}

const text = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value === 'object' && '#text' in value) return String((value as { '#text': unknown })['#text']);
  return String(value);
};

/** Daily editions in the feed, newest first. */
export function parseFeed(xml: string): Edition[] {
  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: false,
    htmlEntities: true,
    // The full edition HTML is not needed, so leave it unparsed.
    stopNodes: ['*.content:encoded'],
  });
  const doc = parser.parse(xml);
  const raw = doc?.rss?.channel?.item;
  const items: Record<string, unknown>[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return items
    .map((item) => {
      const time = Date.parse(text(item.pubDate));
      return {
        title: text(item.title).trim(),
        date: Number.isNaN(time) ? '' : new Date(time).toISOString(),
        link: text(item.link).trim(),
        summary: text(item.description).replace(/\s+/g, ' ').trim(),
      };
    })
    .filter((e) => e.date && e.summary && /\/editions\/\d{4}-\d{2}-\d{2}\/?$/.test(e.link))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export async function fetchEditions(timeoutMs = 10_000): Promise<Edition[]> {
  const res = await fetch(BRIEF_FEED, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8' },
  });
  if (!res.ok) throw new Error(`the feed answered HTTP ${res.status}`);
  const editions = parseFeed(await res.text());
  if (editions.length === 0) throw new Error('the feed has no daily editions');
  return editions;
}
