import { z } from "zod";

import type { SourceAdapter, SourceItem } from "../core/types";

import { stripMarkdown, summarize } from "./text";

const PROPOSALS_PER_PAGE = 10;

const proposalsSchema = z.object({
  proposals: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      summary: z.string(),
      status: z.string(),
      submit_time: z.string(),
    }),
  ),
});

interface CosmosGovOptions {
  /** Short chain label used in the source name, e.g. `babylon`. */
  chain: string;
  /** LCD (REST) endpoint of a node, without a trailing slash. */
  lcdUrl: string;
  /** Builds the public page of a proposal, e.g. a Mintscan link. */
  proposalUrl: (proposalId: string) => string;
  fetchFn?: typeof fetch;
}

const describeStatus = (status: string): string =>
  status.replace("PROPOSAL_STATUS_", "").toLowerCase().replaceAll("_", " ");

/** New on-chain governance proposals of a Cosmos SDK chain (gov module v1). */
export function cosmosGovProposals({
  chain,
  lcdUrl,
  proposalUrl,
  fetchFn = fetch,
}: CosmosGovOptions): SourceAdapter {
  const base = lcdUrl.replace(/\/+$/, "");

  return {
    name: `cosmos-gov:${chain}`,
    async fetchLatest(): Promise<SourceItem[]> {
      const response = await fetchFn(
        `${base}/cosmos/gov/v1/proposals?pagination.reverse=true&pagination.limit=${PROPOSALS_PER_PAGE}`,
        { headers: { Accept: "application/json" } },
      );
      if (!response.ok) {
        throw new Error(
          `Cosmos gov request for ${chain} returned ${response.status}`,
        );
      }

      return proposalsSchema
        .parse(await response.json())
        .proposals.map((proposal) => {
          const title = proposal.title.trim() || "Untitled proposal";
          const status = `Status: ${describeStatus(proposal.status)}.`;
          const body = summarize(stripMarkdown(proposal.summary));
          return {
            id: proposal.id,
            title: `#${proposal.id} ${title}`,
            url: proposalUrl(proposal.id),
            publishedAt: proposal.submit_time,
            summary: body ? `${status} ${body}` : status,
          };
        });
    },
  };
}
