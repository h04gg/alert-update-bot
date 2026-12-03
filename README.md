# alert-bot

A bot that scans Aave, Babylon, and CoreDAO sources and sends new items to a Telegram chat or group.

Each run walks Aave, then Babylon, then CoreDAO. For every source it fetches the latest list, drops items it has already seen, and sends the rest. Seen items are stored in `state.json`, keyed by source name and id.

The first time a source is seen, the bot only records the items that already exist and does not send them. Later runs send only new items. An item is recorded as seen after Telegram accepts it, so a failed send is retried on the next scan.

## Sources

| Party | What is read | Source |
| --- | --- | --- |
| Aave | Releases of `aave-v4`, `aave-v4-sdk`, `aave-sdk`, `aave-v3-origin` | GitHub |
| Aave | Categories `governance`, `risk`, `development` | [governance.aave.com](https://governance.aave.com) |
| Aave | Voting proposals | Snapshot `aavedao.eth` |
| Babylon | Releases of `babylon-toolkit`, `wallet-connector`, `aave-v4-bots`, `babylon` | GitHub |
| Babylon | Categories `announcements`, `gov-proposals` | [forum.babylon.foundation](https://forum.babylon.foundation) |
| Babylon | On-chain proposals | Cosmos gov via LCD |
| Babylon | Topics with "babylon" in the title | Aave forum |
| CoreDAO | Releases of `core-chain`, `core-genesis-contract` | GitHub |
| CoreDAO | Voting proposals | Snapshot `coredaogov.eth` |

The CoreDAO forum (`forum.coredao.org`) is not included yet. The host returns Cloudflare error 1016.

Source lists live in `src/parties/`. Each kind of source is read by an adapter in `src/adapters/`.

## Run locally

Requires Node.js 24 or newer and pnpm.

```bash
pnpm install
cp .env.example .env
```

Fill in `.env`:

| Variable | Required | Meaning |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Yes | Token from BotFather |
| `TELEGRAM_CHAT_ID` | Yes | Chat or group id. Group ids are negative |
| `GITHUB_TOKEN` | No | Raises the GitHub API rate limit. Public repos need no scopes |
| `BABYLON_LCD_URL` | No | Babylon LCD. Defaults to `https://babylon-rest.publicnode.com` |
| `STATE_PATH` | No | State file. Defaults to `state.json` |

```bash
pnpm start
```

`.env` is not committed.

## Scheduled runs

`.github/workflows/radar.yml` runs every 6 hours (01:00, 07:00, 13:00, and 19:00 Vietnam time) and can also be started with **Run workflow** on the Actions tab.

Add two repository secrets under **Settings → Secrets and variables → Actions**:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

Actions provides `GITHUB_TOKEN`. After each scan the workflow commits `state.json` when the file changed.
