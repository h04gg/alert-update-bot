const SUMMARY_MAX_LENGTH = 300;

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
  "&hellip;": "…",
  "&nbsp;": " ",
};

/** Decodes the few entities Discourse puts in excerpts, so the notifier can escape the text once. */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|hellip|nbsp|#39|#x27);/g,
    (entity) => HTML_ENTITIES[entity] ?? entity,
  );
}

/** Drops Markdown markup (images, link targets, headings, emphasis) so the summary reads as plain text. */
export function stripMarkdown(text: string): string {
  return decodeHtmlEntities(text)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__|`)/g, "");
}

/** Collapses whitespace and cuts the text to a short, single-paragraph summary. */
export function summarize(text: string | null | undefined): string {
  if (!text) return "";
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= SUMMARY_MAX_LENGTH
    ? flat
    : `${flat.slice(0, SUMMARY_MAX_LENGTH)}…`;
}
