import { z } from "zod";

import type { SourceAdapter, SourceItem } from "../core/types";

import { decodeHtmlEntities, summarize } from "./text";

const topicSchema = z.object({
  id: z.number(),
  title: z.string(),
  slug: z.string(),
  created_at: z.string(),
  excerpt: z.string().nullish(),
});

const categorySchema = z.object({
  topic_list: z.object({
    topics: z.array(
      topicSchema.extend({
        visible: z.boolean(),
        archetype: z.string(),
      }),
    ),
  }),
});

const searchSchema = z.object({
  topics: z.array(topicSchema).default([]),
  posts: z
    .array(z.object({ topic_id: z.number(), blurb: z.string().nullish() }))
    .default([]),
});

interface DiscourseOptions {
  /** Forum host, without scheme, e.g. `governance.aave.com`. */
  host: string;
  fetchFn?: typeof fetch;
}

interface CategoryOptions extends DiscourseOptions {
  /** Discourse category slug and numeric id, both needed for `/c/{slug}/{id}.json`. */
  category: { slug: string; id: number };
}

interface SearchOptions extends DiscourseOptions {
  /**
   * Discourse search query. Results are ordered by latest activity, not by
   * creation, so an old topic with a new reply can show up as "new" the first
   * time it is seen.
   */
  query: string;
}

const topicUrl = (host: string, topic: { slug: string; id: number }): string =>
  `https://${host}/t/${topic.slug}/${topic.id}`;

async function getJson(fetchFn: typeof fetch, url: string): Promise<unknown> {
  const response = await fetchFn(url, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Discourse request ${url} returned ${response.status}`);
  }
  return response.json();
}

/** New topics in one forum category, newest created first. Replies do not resurface old topics. */
export function discourseCategory({
  host,
  category,
  fetchFn = fetch,
}: CategoryOptions): SourceAdapter {
  return {
    name: `forum:${host}/${category.slug}`,
    async fetchLatest(): Promise<SourceItem[]> {
      const body = await getJson(
        fetchFn,
        `https://${host}/c/${category.slug}/${category.id}.json?order=created`,
      );
      return categorySchema
        .parse(body)
        .topic_list.topics.filter(
          (topic) => topic.visible && topic.archetype === "regular",
        )
        .map((topic) => ({
          id: String(topic.id),
          title: topic.title,
          url: topicUrl(host, topic),
          publishedAt: topic.created_at,
          summary: summarize(decodeHtmlEntities(topic.excerpt ?? "")),
        }));
    },
  };
}

/** New topics on a forum that match a search query, e.g. `babylon in:title`. */
export function discourseSearch({
  host,
  query,
  fetchFn = fetch,
}: SearchOptions): SourceAdapter {
  return {
    name: `forum:${host}?q=${query}`,
    async fetchLatest(): Promise<SourceItem[]> {
      const body = await getJson(
        fetchFn,
        `https://${host}/search.json?q=${encodeURIComponent(`${query} order:latest_topic`)}`,
      );
      const { topics, posts } = searchSchema.parse(body);
      const blurbs = new Map<number, string>();
      for (const post of posts) {
        if (post.blurb && !blurbs.has(post.topic_id)) {
          blurbs.set(post.topic_id, post.blurb);
        }
      }
      return topics.map((topic) => ({
        id: String(topic.id),
        title: topic.title,
        url: topicUrl(host, topic),
        publishedAt: topic.created_at,
        summary: summarize(decodeHtmlEntities(blurbs.get(topic.id) ?? "")),
      }));
    },
  };
}
