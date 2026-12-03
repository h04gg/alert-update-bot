import { runRadar } from "./core/runRadar";
import { loadState, saveState } from "./core/state";
import { createTelegramNotifier } from "./notify/telegram";
import { aaveParty } from "./parties/aave";
import { babylonParty } from "./parties/babylon";
import { coredaoParty } from "./parties/coredao";

const DEFAULT_STATE_PATH = "state.json";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

async function main(): Promise<void> {
  const githubToken = process.env.GITHUB_TOKEN || undefined;
  const statePath = process.env.STATE_PATH || DEFAULT_STATE_PATH;

  const notifier = createTelegramNotifier({
    token: requireEnv("TELEGRAM_BOT_TOKEN"),
    chatId: requireEnv("TELEGRAM_CHAT_ID"),
  });

  const result = await runRadar({
    parties: [
      aaveParty(githubToken),
      babylonParty({
        githubToken,
        lcdUrl: process.env.BABYLON_LCD_URL || undefined,
      }),
      coredaoParty(githubToken),
    ],
    state: await loadState(statePath),
    notifier,
    log: console.log,
  });

  await saveState(statePath, result.state);
  console.log(
    `Done: ${result.notified} notified, ${result.baselined} baselined, ${result.failures.length} failures`,
  );

  if (result.failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
