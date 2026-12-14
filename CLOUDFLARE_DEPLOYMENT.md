# Cloudflare Workers deployment

This website is a Next.js 16 App Router project compiled with Vinext and Vite for Cloudflare Workers. It is not a static Cloudflare Pages project. The production Worker entrypoint is `worker/index.ts`; the build generates `dist/server/wrangler.json` and static assets in `dist/client`.

## Project requirements

- Node.js 22.13 or newer
- npm (the repository includes `package-lock.json`)
- Cloudflare Wrangler (already included as a development dependency)
- A Cloudflare account for deployment

## Validate locally

From the repository folder, run:

```bash
npm ci
npm run check
npm run lint
npm run build
npm run cloudflare:dry-run
```

The dry run prepares the upload but does not deploy anything.

## Option A: Cloudflare Workers Builds with GitHub

Use **Workers & Pages → Create → Import a repository** and select the **Workers** workflow.

Recommended settings:

- Repository: `rajengiri/rajen01`
- Production branch: `main`
- Root directory: `/` (or leave blank)
- Build command: `npm run build`
- Deploy command: `npm run cloudflare:deploy:built`
- Node version: 22.13 or newer

Use the verified custom domain as the public website origin:

```text
NEXT_PUBLIC_SITE_URL=https://digitalrajen.com
```

This value is public and is used for canonical URLs, the sitemap, and the contact form return URL. Do not put passwords or API tokens in it.

### Fixing “Error connecting to git account”

This authorization problem is outside the website code and must be fixed in Cloudflare/GitHub:

1. Confirm which GitHub account owns `rajengiri/rajen01`.
2. In GitHub, open **Settings → Applications → Installed GitHub Apps → Cloudflare Workers and Pages → Configure**.
3. Make sure the installation is under the `rajengiri` account (not another account) and that `rajen01` is selected.
4. In Cloudflare, open **Workers & Pages → your Worker → Settings → Builds → Git repository → Manage**.
5. Remove only the broken Cloudflare-to-GitHub connection if needed, then reconnect while signed into the GitHub account that owns `rajengiri/rajen01`.
6. Allow browser pop-ups and third-party cookies temporarily for `dash.cloudflare.com` and `github.com`, then retry.

The local Git remote is `https://github.com/rajengiri/rajen01.git`. If Cloudflare was authorized against a different GitHub username, selecting the repository in another GitHub App installation will not complete the OAuth connection.

## Option B: Wrangler CLI without GitHub integration

This method builds and deploys directly from your computer.

1. Open PowerShell in the project folder.
2. Install the locked dependencies:

   ```powershell
   npm ci
   ```

3. Sign in to Cloudflare:

   ```powershell
   npx wrangler login
   ```

4. Validate without deploying:

   ```powershell
   npm run check
   npm run lint
   npm run cloudflare:dry-run
   ```

5. When you are ready to publish, run:

   ```powershell
   npm run cloudflare:deploy
   ```

6. If the environment variable is not already configured, set the verified public website origin for future builds and deploy again:

   ```powershell
   $env:NEXT_PUBLIC_SITE_URL="https://digitalrajen.com"
   npm run cloudflare:deploy
   ```

Wrangler login and the final deploy are intentionally not run automatically by this preparation.

## Important files

- `wrangler.jsonc` — source Cloudflare Worker name, entrypoint, compatibility settings, and observability
- `vite.config.ts` — Vinext/Vite build and Cloudflare Vite plugin integration
- `worker/index.ts` — production Worker fetch handler
- `next.config.ts` — Next-compatible application settings (currently no special options required)
- `.openai/hosting.json` — existing Codex Sites identity; it does not replace `wrangler.jsonc` for standalone Cloudflare deployment
- `dist/server/wrangler.json` — generated deployment manifest; do not edit by hand

## Contact form

The visible consultation form submits through FormSubmit to `rajen.digitalmkt@gmail.com`. No Cloudflare secret is required for that current client-side flow. The optional `/api/contact` route is separate and needs a `CONTACT_FORM_WEBHOOK_URL` runtime secret only if the form is later changed to use that API route.
