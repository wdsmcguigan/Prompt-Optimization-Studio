# ✦ Prompt Optimization Studio

Transform your text-classification prompts with Claude. A small React + Vite single-page app with a serverless API route that calls the Anthropic API securely (your key stays on the server, never in the browser).

## Architecture

```
Browser (React UI)  ──POST /api/optimize──►  Vercel Serverless Function  ──►  Anthropic API
src/App.tsx                                  api/optimize.ts                  (ANTHROPIC_API_KEY)
```

The browser never sees your API key. All calls to Claude go through `api/optimize.ts`, which reads `ANTHROPIC_API_KEY` from the server environment.

## Local development

You need Node 18+ and an Anthropic API key.

```bash
npm install

# Option A — full app (UI + /api), recommended:
npm i -g vercel        # one-time
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env   # used by `vercel dev`
vercel dev             # serves the UI and runs the /api function locally

# Option B — UI only (the optimize button won't work without the API):
npm run dev
```

Open the URL printed in the terminal.

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel, **Add New → Project** and import the repo. Vercel auto-detects Vite (build: `npm run build`, output: `dist`) and the `api/` serverless function — no extra config needed.
3. In **Project → Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` = your key from https://console.anthropic.com/settings/keys
4. Deploy.

## Models

Selectable in the UI and enforced server-side (`api/optimize.ts`):

| Label        | Model ID            |
| ------------ | ------------------- |
| Haiku 4.5    | `claude-haiku-4-5`  |
| Sonnet 4.6   | `claude-sonnet-4-6` |
| Opus 4.8     | `claude-opus-4-8`   |

## Project layout

```
api/optimize.ts   Serverless function — builds the prompt, calls Claude, returns JSON
src/App.tsx       The UI
src/main.tsx      React entry point
index.html        HTML shell
```
