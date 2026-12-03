import { cosmosGovProposals } from "../../adapters/cosmosGov";
import { discourseCategory, discourseSearch } from "../../adapters/discourse";
import { githubReleases } from "../../adapters/github";
import type { PartyConfig } from "../../core/types";

const BABYLON_RELEASE_REPOS: readonly string[] = [
  "babylon-toolkit",
  "wallet-connector",
  "aave-v4-bots",
  "babylon",
];

const BABYLON_FORUM_HOST = "forum.babylon.foundation";

// Ids come from https://forum.babylon.foundation/categories.json.
const BABYLON_FORUM_CATEGORIES: readonly { slug: string; id: number }[] = [
  { slug: "announcements", id: 6 },
  { slug: "gov-proposals", id: 9 },
];

// Babylon proposals that live on the Aave forum (e.g. the TBV integration).
const AAVE_FORUM_HOST = "governance.aave.com";
const AAVE_FORUM_BABYLON_QUERY = "babylon in:title";

// Public Babylon mainnet (bbn-1) LCD. Override with BABYLON_LCD_URL.
export const DEFAULT_BABYLON_LCD_URL = "https://babylon-rest.publicnode.com";

interface BabylonPartyOptions {
  githubToken?: string;
  lcdUrl?: string;
}

export function babylonParty({
  githubToken,
  lcdUrl = DEFAULT_BABYLON_LCD_URL,
}: BabylonPartyOptions = {}): PartyConfig {
  return {
    party: "babylon",
    sources: [
      ...githubReleases({
        owner: "babylonlabs-io",
        repos: BABYLON_RELEASE_REPOS,
        token: githubToken,
      }),
      ...BABYLON_FORUM_CATEGORIES.map((category) =>
        discourseCategory({ host: BABYLON_FORUM_HOST, category }),
      ),
      cosmosGovProposals({
        chain: "babylon",
        lcdUrl,
        proposalUrl: (id) => `https://www.mintscan.io/babylon/proposals/${id}`,
      }),
      discourseSearch({
        host: AAVE_FORUM_HOST,
        query: AAVE_FORUM_BABYLON_QUERY,
      }),
    ],
  };
}
