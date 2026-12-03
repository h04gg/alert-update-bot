import type { RadarState } from "./state";
import type { Notifier, PartyConfig, SourceItem } from "./types";

/** Seen ids kept per source. Larger than any page an adapter fetches. */
const MAX_SEEN_IDS_PER_SOURCE = 200;

export interface RunResult {
  state: RadarState;
  notified: number;
  /** Items recorded as seen on a source's first scan, without a notification. */
  baselined: number;
  /** One line per source or notification that failed. */
  failures: string[];
}

interface RunOptions {
  parties: PartyConfig[];
  state: RadarState;
  notifier: Notifier;
  log: (message: string) => void;
}

const byPublishedAtAscending = (a: SourceItem, b: SourceItem): number =>
  Date.parse(a.publishedAt) - Date.parse(b.publishedAt);

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * One scan over every party and source.
 *
 * A source that fails is logged and skipped; the rest still run. A source
 * seen for the first time is only recorded, so adding a source does not
 * flood the chat with its history. An item is recorded as seen only after
 * its notification was sent, so a failed send is retried on the next scan.
 */
export async function runRadar({
  parties,
  state,
  notifier,
  log,
}: RunOptions): Promise<RunResult> {
  const sources = { ...state.sources };
  const failures: string[] = [];
  let notified = 0;
  let baselined = 0;

  for (const party of parties) {
    for (const adapter of party.sources) {
      let items: SourceItem[];
      try {
        items = await adapter.fetchLatest();
      } catch (error) {
        const message = `${party.party} / ${adapter.name}: fetch failed: ${describeError(error)}`;
        log(message);
        failures.push(message);
        continue;
      }

      const known = sources[adapter.name];
      if (known === undefined) {
        sources[adapter.name] = items.map((item) => item.id);
        baselined += items.length;
        log(`${party.party} / ${adapter.name}: first scan, recorded ${items.length} items`);
        continue;
      }

      const knownIds = new Set(known);
      const fresh = items
        .filter((item) => !knownIds.has(item.id))
        .sort(byPublishedAtAscending);

      const sentIds: string[] = [];
      for (const item of fresh) {
        try {
          await notifier.send({ ...item, party: party.party, source: adapter.name });
          sentIds.push(item.id);
          notified += 1;
        } catch (error) {
          const message = `${party.party} / ${adapter.name}: notification for ${item.id} failed: ${describeError(error)}`;
          log(message);
          failures.push(message);
          break;
        }
      }

      sources[adapter.name] = [...known, ...sentIds].slice(-MAX_SEEN_IDS_PER_SOURCE);
      log(`${party.party} / ${adapter.name}: ${fresh.length} new, ${sentIds.length} sent`);
    }
  }

  return { state: { sources }, notified, baselined, failures };
}
