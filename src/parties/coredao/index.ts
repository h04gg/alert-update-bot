import { githubReleases } from "../../adapters/github";
import { snapshotProposals } from "../../adapters/snapshot";
import type { PartyConfig } from "../../core/types";

const COREDAO_RELEASE_REPOS: readonly string[] = [
  "core-chain",
  "core-genesis-contract",
];

const COREDAO_SNAPSHOT_SPACE = "coredaogov.eth";

// forum.coredao.org (CIPs, announcements, security) is not added yet: it
// answers with Cloudflare error 1016, so every scan would report a failure.

export function coredaoParty(githubToken?: string): PartyConfig {
  return {
    party: "coredao",
    sources: [
      ...githubReleases({
        owner: "coredao-org",
        repos: COREDAO_RELEASE_REPOS,
        token: githubToken,
      }),
      snapshotProposals({ space: COREDAO_SNAPSHOT_SPACE }),
    ],
  };
}
