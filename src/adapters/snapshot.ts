import { z } from "zod";

import type { SourceAdapter, SourceItem } from "../core/types";

import { stripMarkdown, summarize } from "./text";

const SNAPSHOT_API_URL = "https://hub.snapshot.org/graphql";
const PROPOSALS_PER_PAGE = 10;

const QUERY = `
  query Proposals($space: String!, $first: Int!) {
    proposals(
      first: $first
      where: { space: $space }
      orderBy: "created"
      orderDirection: desc
    ) {
      id
      title
      body
      created
      start
      end
      link
    }
  }
`;

const responseSchema = z.object({
  errors: z.array(z.object({ message: z.string() })).optional(),
  data: z
    .object({
      proposals: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          body: z.string().nullish(),
          created: z.number(),
          start: z.number(),
          end: z.number(),
          link: z.string().nullish(),
        }),
      ),
    })
    .nullish(),
});

interface SnapshotOptions {
  /** Snapshot space id, e.g. `aavedao.eth`. */
  space: string;
  fetchFn?: typeof fetch;
}

const toIso = (unixSeconds: number): string =>
  new Date(unixSeconds * 1000).toISOString();

const formatVotingWindow = (start: number, end: number): string =>
  `Voting ${toIso(start).slice(0, 16).replace("T", " ")} → ${toIso(end).slice(0, 16).replace("T", " ")} UTC.`;

/** New proposals in a Snapshot space, i.e. votes that were just opened or scheduled. */
export function snapshotProposals({
  space,
  fetchFn = fetch,
}: SnapshotOptions): SourceAdapter {
  return {
    name: `snapshot:${space}`,
    async fetchLatest(): Promise<SourceItem[]> {
      const response = await fetchFn(SNAPSHOT_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: QUERY,
          variables: { space, first: PROPOSALS_PER_PAGE },
        }),
      });
      if (!response.ok) {
        throw new Error(
          `Snapshot request for ${space} returned ${response.status}`,
        );
      }

      const { errors, data } = responseSchema.parse(await response.json());
      if (errors?.length) {
        throw new Error(
          `Snapshot request for ${space} failed: ${errors.map((error) => error.message).join("; ")}`,
        );
      }
      if (!data) throw new Error(`Snapshot returned no data for ${space}`);

      return data.proposals.map((proposal) => {
        const window = formatVotingWindow(proposal.start, proposal.end);
        const body = summarize(stripMarkdown(proposal.body ?? ""));
        return {
          id: proposal.id,
          title: proposal.title,
          url:
            proposal.link ??
            `https://snapshot.org/#/${space}/proposal/${proposal.id}`,
          publishedAt: toIso(proposal.created),
          summary: body ? `${window} ${body}` : window,
        };
      });
    },
  };
}
