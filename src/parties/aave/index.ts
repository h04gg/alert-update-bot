import { discourseCategory } from "../../adapters/discourse";
import { githubReleases } from "../../adapters/github";
import { snapshotProposals } from "../../adapters/snapshot";
import type { PartyConfig } from "../../core/types";

const AAVE_RELEASE_REPOS: readonly string[] = [
  "aave-v4",
  "aave-v4-sdk",
  "aave-sdk",
];

const AAVE_DAO_RELEASE_REPOS: readonly string[] = ["aave-v3-origin"];

const AAVE_FORUM_HOST = "governance.aave.com";

// Forum categories that carry protocol changes. Ids come from
// https://governance.aave.com/categories.json.
const AAVE_FORUM_CATEGORIES: readonly { slug: string; id: number }[] = [
  { slug: "governance", id: 4 },
  { slug: "risk", id: 7 },
  { slug: "development", id: 26 },
];

const AAVE_SNAPSHOT_SPACE = "aavedao.eth";

export function aaveParty(githubToken?: string): PartyConfig {
  return {
    party: "aave",
    sources: [
      ...githubReleases({
        owner: "aave",
        repos: AAVE_RELEASE_REPOS,
        token: githubToken,
      }),
      ...githubReleases({
        owner: "aave-dao",
        repos: AAVE_DAO_RELEASE_REPOS,
        token: githubToken,
      }),
      ...AAVE_FORUM_CATEGORIES.map((category) =>
        discourseCategory({ host: AAVE_FORUM_HOST, category }),
      ),
      snapshotProposals({ space: AAVE_SNAPSHOT_SPACE }),
    ],
  };
}
