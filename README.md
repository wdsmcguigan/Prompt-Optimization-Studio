# ✦ Prompt Optimization Studio

Transform your text-classification prompts with Claude. A small React + Vite single-page app with a serverless API route that calls the Anthropic API securely (your key stays on the server, never in the browser).

## Architecture

```
Browser (React UI)  ──POST /api/optimize──►  Vercel Serverless Function  ──►  Anthropic API
src/App.tsx                                  api/optimize.ts                  (ANTHROPIC_API_KEY)
```

The browser never sees your API keys. All model calls go through `api/optimize.ts`, which routes to Anthropic (Claude) or Google (Gemini) based on the chosen model and reads the matching key from the server environment.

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
3. In **Project → Settings → Environment Variables**, add the keys for the providers you want to offer:
   - `ANTHROPIC_API_KEY` — from https://console.anthropic.com/settings/keys (Claude models)
   - `GEMINI_API_KEY` — from https://aistudio.google.com/apikey (Gemini models)

   You only need a key for the providers you use; selecting a model whose key is missing returns a clear error.
4. Deploy.

## Models

Selectable in the UI and enforced server-side (`api/optimize.ts`):

| Provider  | Label             | Model ID            | Key               |
| --------- | ----------------- | ------------------- | ----------------- |
| Anthropic | Haiku 4.5         | `claude-haiku-4-5`  | `ANTHROPIC_API_KEY` |
| Anthropic | Sonnet 4.6        | `claude-sonnet-4-6` | `ANTHROPIC_API_KEY` |
| Anthropic | Opus 4.8          | `claude-opus-4-8`   | `ANTHROPIC_API_KEY` |
| Google    | Gemini 2.5 Flash  | `gemini-2.5-flash`  | `GEMINI_API_KEY`  |
| Google    | Gemini 2.5 Pro    | `gemini-2.5-pro`    | `GEMINI_API_KEY`  |

## Project layout

```
api/optimize.ts          Serverless function — builds the prompt, routes to the provider, returns JSON
src/App.tsx              The UI
src/main.tsx             React entry point
index.html               HTML shell (favicon / manifest / iOS meta tags)
public/                  Static assets served at the site root
  manifest.webmanifest   PWA manifest (name, theme color, icons)
  icon-*.png, favicon.*  Home-screen / favicon icons
scripts/generate-icons.mjs  Regenerates the icons from the brand sparkle mark
```

## App icons

The home-screen / favicon icons are committed under `public/`. To tweak the design
(colors, sparkle shape), edit `scripts/generate-icons.mjs` and regenerate:

```bash
npm i sharp --no-save && node scripts/generate-icons.mjs
```
