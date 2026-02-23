# Mattermost Translate Bot

AI-powered translation slash command for [Mattermost](https://mattermost.com) using OpenAI GPT-4o-mini.

Translate messages directly in chat with `/translate`. Supports inline text, reply-to-translate, and per-user default language preferences.

## Features

- `/translate en Привет мир` — translate inline text to any supported language
- `/translate` as a reply — translate the parent message to your default language
- `/translate settings hr` — set your default target language
- Per-user language preferences persisted across restarts
- Async responses — bot replies in-channel after translating
- Lightweight Docker deployment alongside Mattermost

## Supported Languages

| Code | Language |
|------|----------|
| `hr` | Croatian (Hrvatski) |
| `en` | English |
| `ru` | Russian (Русский) |
| `hi` | Hindi (हिन्दी) |
| `uk` | Ukrainian (Українська) |
| `de` | German (Deutsch) |
| `fr` | French (Français) |
| `es` | Spanish (Español) |

Add more by editing the `LANGUAGES` object in `translator.js`.

## Architecture

```
User: /translate en Привет, как дела?
             |
   Mattermost (slash command)
             |
   HTTP POST → translate-bot:3002
             |
   translate-bot → OpenAI API (gpt-4o-mini)
             |
   Mattermost ← async response (in_channel)
```

## Setup

### 1. Clone and configure

```bash
git clone https://github.com/wsagency/mattermost-translate-bot.git
cd mattermost-translate-bot
cp .env.example .env
```

Edit `.env` with your credentials:

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI API key ([get one](https://platform.openai.com/api-keys)) |
| `MATTERMOST_URL` | Your Mattermost server URL (e.g. `https://chat.example.com`) |
| `MATTERMOST_BOT_TOKEN` | Bot account token (System Console → Bot Accounts) |
| `MATTERMOST_SLASH_TOKEN` | Slash command verification token (see step 3) |
| `PORT` | Service port (default: `3002`) |

### 2. Deploy with Docker

**Standalone:**

```bash
docker compose up -d
```

**As part of an existing Mattermost stack**, add to your `docker-compose.yml`:

```yaml
translate-bot:
  build: /path/to/mattermost-translate-bot
  container_name: mattermost_translate_bot
  restart: unless-stopped
  ports:
    - "127.0.0.1:3002:3002"
  env_file:
    - /path/to/mattermost-translate-bot/.env
  volumes:
    - translate-bot-data:/app/data
  networks:
    - your-mattermost-network
```

And add `translate-bot-data` to your `volumes:` section.

### 3. Create the slash command

In Mattermost System Console → Integrations → Slash Commands:

| Setting | Value |
|---------|-------|
| Title | Translate |
| Trigger Word | `translate` |
| Request URL | `http://translate-bot:3002/translate` |
| Request Method | POST |
| Autocomplete | Yes |
| Autocomplete Hint | `[lang] [text] or reply to a message` |

Copy the generated **Token** into your `.env` as `MATTERMOST_SLASH_TOKEN`.

### 4. Allow internal connections

If using Docker networking, add `translate-bot` to the allowed internal connections:

```
System Console → Environment → Developer → Allow untrusted internal connections to: translate-bot
```

Or via mmctl:

```bash
mmctl config set ServiceSettings.AllowedUntrustedInternalConnections "translate-bot" --local
```

### 5. Verify

```bash
curl http://localhost:3002/health
# {"status":"ok","service":"translate-bot"}
```

Then test in Mattermost: `/translate en Hola mundo`

## Usage

```
/translate en Привет мир              Translate to English
/translate ru Hello world             Translate to Russian
/translate hr Wie geht's?            Translate to Croatian
/translate                            Reply to a message: translate to your default language
/translate settings en                Set your default target language to English
/translate settings                   Show your current default language
/translate languages                  List all supported languages
```

## Cost

GPT-4o-mini pricing (~$0.15/M input + ~$0.60/M output tokens):

| Usage | Estimated monthly cost |
|-------|----------------------|
| 50 translations/day | ~$0.03 |
| 100 translations/day | ~$0.05-0.10 |
| 500 translations/day | ~$0.25-0.50 |

## Development

Run locally without Docker:

```bash
npm install
cp .env.example .env
# Edit .env with your credentials
node server.js
```

## License

[MIT](LICENSE)
