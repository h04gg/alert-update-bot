import { z } from "zod";

import type { SourceAdapter, SourceItem } from "../core/types";

import { summarize } from "./text";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";
const RELEASES_PER_PAGE = 10;

const releasesSchema = z.array(
  z.object({
    id: z.number(),
    tag_name: z.string(),
    name: z.string().nullable(),
    html_url: z.string(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    published_at: z.string().nullable(),
    body: z.string().nullable(),
  }),
);

interface GithubReleasesOptions {
  owner: string;
  /** Allowlist. Only these repos are read, never the whole org. */
  repos: readonly string[];
  token?: string;
  fetchFn?: typeof fetch;
}

function createReleasesAdapter({
  owner,
  repo,
  token,
  fetchFn = fetch,
}: {
  owner: string;
  repo: string;
  token?: string;
  fetchFn?: typeof fetch;
}): SourceAdapter {
  const name = `github:${owner}/${repo}`;

  return {
    name,
    async fetchLatest(): Promise<SourceItem[]> {
      const response = await fetchFn(
        `${GITHUB_API_URL}/repos/${owner}/${repo}/releases?per_page=${RELEASES_PER_PAGE}`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": GITHUB_API_VERSION,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );
      if (!response.ok) {
        throw new Error(
          `GitHub releases request for ${owner}/${repo} returned ${response.status}`,
        );
      }

      const releases = releasesSchema.parse(await response.json());

      return releases
        .filter((release) => !release.draft)
        .map((release) => {
          if (release.published_at === null) {
            throw new Error(
              `Release ${release.tag_name} of ${owner}/${repo} is published but has no published_at`,
            );
          }
          const title = release.name?.trim() || release.tag_name;
          return {
            id: String(release.id),
            title: `${repo} ${title}${release.prerelease ? " (pre-release)" : ""}`,
            url: release.html_url,
            publishedAt: release.published_at,
            summary: summarize(release.body),
          };
        });
    },
  };
}

/**
 * One adapter per repo, so a repo that fails (renamed, rate limited) does not
 * hide the releases of the others.
 */
export function githubReleases({
  owner,
  repos,
  token,
  fetchFn,
}: GithubReleasesOptions): SourceAdapter[] {
  return repos.map((repo) =>
    createReleasesAdapter({ owner, repo, token, fetchFn }),
  );
}
