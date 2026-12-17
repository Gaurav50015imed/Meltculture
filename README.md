# Melt Culture — Next.js + Payload storefront with Razorpay checkout

The exported Figma Make storefront plus a shopping bag, catalog-driven INR prices, shipping form, Razorpay payments (UPI, cards, netbanking, wallets) and an **Orders** collection in the Payload admin.

## Quick start (local)
```bash
cp .env.example .env      # then fill in the values below
pnpm install
pnpm dev                  # http://localhost:3000
```
Requires Node 24+ and pnpm (see `engines` in `package.json`). Open `/admin` once to create your admin user; **Orders** appear in the sidebar.

### Environment variables (`.env`, never committed)
| Variable | Purpose |
|---|---|
| `PAYLOAD_SECRET` | Long random string (`openssl rand -hex 32`) |
| `DATABASE_URI` | `file:./melt-culture.db` (SQLite) or a `libsql://…` URL (+ `DATABASE_AUTH_TOKEN`). Unset = original Figma Make content system |
| `FIGMA_EID`, `FIGMA_CONTENT_API_CONTENT_SYSTEM_ID` | Must be non-empty for the Figma config loader in standalone mode (any value, e.g. `local-dev` / `local`) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | From Razorpay Dashboard → Account & Settings → API Keys. Start with **Test** keys (`rzp_test_…`) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Optional mirror of the key id (checkout uses the id returned by the server) |
| `PRICES_CONFIRMED` | Must be `true` before **live** (`rzp_live_…`) payments are accepted |

## Razorpay setup
1. Copy `.env.example` to `.env`, set `PAYLOAD_SECRET`, keep `DATABASE_URI=file:./melt-culture.db`, and add Razorpay **Test** keys. Run `pnpm dev`, add a product to the bag, press **Checkout → Pay with Razorpay**, and use Razorpay's test credentials (see their docs).
2. The server never trusts browser prices: `POST /api/razorpay/create-order` re-prices the cart from `src/lib/catalog.ts`, creates the Razorpay order and saves a `pending` order; `POST /api/razorpay/verify-payment` checks the HMAC-SHA256 signature and marks it `paid` / `failed` (idempotent).
3. **Confirm or replace every price** in `src/lib/catalog.ts` before taking real orders. Cards and checkout read from this catalog; the server also recalculates totals from it. The current amounts are starter values, not verified business pricing. Keep `PRICES_CONFIRMED=false` until your prices are final.
4. Recommended before launch: add a Razorpay webhook (`payment.captured`) so orders are still marked paid if a customer closes the tab right after paying (not included).

Do not put the Razorpay secret in client code or commit `.env`. Only the public key ID is sent to the browser. The prices currently displayed are starter values; confirm each amount and any delivery charge before setting `PRICES_CONFIRMED=true` or accepting live payments.

## Database and migrations
- **Dev (`pnpm dev`)**: the schema is pushed automatically.
- **Production**: tables come from `src/migrations/`, which run automatically on start. After changing any collection, run `pnpm payload migrate:create <name>` and commit the new migration.

## Deploy
```bash
pnpm install --frozen-lockfile
pnpm build         # needs internet (Google Fonts are fetched at build time)
pnpm start
```
- **VPS / Docker (simplest)**: SQLite and `/media` uploads need a persistent disk. Set the env vars above on the server.
- **Vercel (Razorpay checkout)**: import this repository and deploy the `main` branch using the standard Next.js build (`pnpm build`), not `pnpm build:pages`. Add these server environment variables in **Project Settings → Environment Variables** for Production (and Preview if testing there): `PAYLOAD_SECRET`, `DATABASE_URI` (a remote Turso/libSQL URL, not `file:`), `DATABASE_AUTH_TOKEN`, `FIGMA_EID`, `FIGMA_CONTENT_API_CONTENT_SYSTEM_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `PRICES_CONFIRMED=false` until every catalog price is confirmed. Set `FIGMA_PUBLIC_URL` to the final public URL if known. Redeploy after adding or changing variables. Never use a `NEXT_PUBLIC_` prefix for secrets. Vercel filesystem storage is ephemeral; configure cloud storage separately if you plan to upload media in Payload Admin.
- Set the env vars in your host's dashboard, never in the repository.

### GitHub Pages (static storefront)
The checked-in workflow at `.github/workflows/github-pages.yml` can publish a static storefront when manually dispatched from the Actions tab. Use the Vercel deployment above for a live store with Razorpay checkout.

1. Upload/commit the whole project, including the hidden `.github` folder, to a GitHub repository on the `main` branch.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. Open **Actions** and let the `Deploy storefront to GitHub Pages` workflow finish. The workflow detects the repository name and configures the correct project-site path automatically.

For a custom domain or nonstandard Pages URL, add repository Actions variables under **Settings → Secrets and variables → Actions → Variables**:
- `FIGMA_PUBLIC_URL`: the complete public site URL (for example, `https://shop.example.com`).
- `GHPAGES_BASE_PATH`: the URL path prefix, normally `/<repository-name>` for a project site.
- `GHPAGES_ROOT_PATH`: set to `true` when the site is served from the domain root (for example, on a custom domain). This overrides the default project-site prefix.

GitHub Pages only hosts static files: Payload Admin, its API, and Razorpay server endpoints are excluded from this build. Online checkout is deliberately disabled there; it will not redirect buyers to WhatsApp or pretend to take payment. Image validation is warning-only in the Pages workflow, so an image issue will not prevent the static storefront from deploying.

## Images
All files in `public/assets/` are real images. The product and hero photos currently come from the supplied `melt-culture-site/images` set (screenshot-resolution crops): to upgrade one, overwrite the file in `public/assets/` with your high-res version under the **same filename**. `pnpm check:assets` fails if a Git LFS pointer stub sneaks back in.

## Routes
`/`, `/shop`, `/christmas`, `/gifting`, `/collectibles`, `/flora-fauna`, `/edible-illusions`, `/spooky-goth`, `/indian-festivities`, `/our-pov`. The server-hosted app redirects `/shop-all`, `/flora-and-fauna` and `/spooky-and-goth`; GitHub Pages does not support those redirects.

## What was added or changed
New: `src/lib/catalog.ts`, `src/lib/contact.ts`, `src/collections/Orders.ts`, `src/migrations/`, `src/app/api/razorpay/*`, `src/components/storefront/{bag.ts,BagCheckout.tsx,bag.css}`, `scripts/check-assets.mjs`, `.env.example`.
Edited: `StorefrontApp.tsx` (bag wiring and catalog price display), `SmallScreenExperience.tsx` (mobile pricing and checkout actions), `payload.config.ts` (Orders, optional standalone DB), `next.config.ts` (route aliases), `package.json`.
