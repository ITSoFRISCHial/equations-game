This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Deployment

The app is a static export (`out/`) served by the Cloudflare Worker `equations-game`. `worker/index.ts` adds host-based routing.

| URL | Result |
|---|---|
| `times.jeremyfrisch.org/` and `/times` | Times game |
| `times.jeremyfrisch.org/add` | Add/subtract game |
| `equationsgame.jeremyfrisch.org/` | Redirects to `times.jeremyfrisch.org/` |

Cloudflare Workers Builds deploys `main` to production and builds a preview for each pull request. Do not run a manual deploy command. `/deployment.json` reports the live commit.

DNS for `jeremyfrisch.org` is on Cloudflare. The shared deployment CLI is `~/.local/bin/deploy-cloudflare`.
