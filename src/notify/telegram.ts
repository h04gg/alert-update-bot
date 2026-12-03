import type { Notifier, PartyId, RadarItem } from "../core/types";

const TELEGRAM_API_URL = "https://api.telegram.org";
const SEND_INTERVAL_MS = 1100;
const TITLE_MAX_LENGTH = 200;

const PARTY_LABELS: Record<PartyId, string> = {
  aave: "Aave",
  babylon: "Babylon",
  coredao: "CoreDAO",
};

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const truncate = (text: string, maxLength: number): string =>
  text.length <= maxLength ? text : `${text.slice(0, maxLength)}…`;

const formatTimestamp = (iso: string): string =>
  `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`;

export function formatItemHtml(item: RadarItem): string {
  const header = `<b>[${escapeHtml(PARTY_LABELS[item.party])} · ${escapeHtml(item.source)}]</b> ${escapeHtml(truncate(item.title, TITLE_MAX_LENGTH))}`;
  const summary = item.summary ? `\n${escapeHtml(item.summary)}` : "";
  const footer = `\n<a href="${escapeHtml(item.url)}">Open</a> · ${formatTimestamp(item.publishedAt)}`;
  return `${header}${summary}${footer}`;
}

interface TelegramNotifierOptions {
  token: string;
  chatId: string;
  fetchFn?: typeof fetch;
  sleepFn?: (ms: number) => Promise<void>;
}

export function createTelegramNotifier({
  token,
  chatId,
  fetchFn = fetch,
  sleepFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: TelegramNotifierOptions): Notifier {
  return {
    async send(item: RadarItem): Promise<void> {
      const response = await fetchFn(
        `${TELEGRAM_API_URL}/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: formatItemHtml(item),
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `Telegram sendMessage returned ${response.status}: ${await response.text()}`,
        );
      }
      await sleepFn(SEND_INTERVAL_MS);
    },
  };
}
