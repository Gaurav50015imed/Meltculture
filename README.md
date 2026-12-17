# Melt Culture — Next.js + Payload storefront with Razorpay checkout

The exported Figma Make storefront (design, CSS and copy untouched) plus a shopping bag, shipping form, Razorpay payments (UPI, cards, netbanking, wallets) and an **Orders** collection in the Payload admin.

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
1. Add Test keys to `.env`, run `pnpm dev`, add a product to the bag, press **Checkout → Pay with Razorpay** and pay with Razorpay's test credentials (see their docs).
2. The server never trusts browser prices: `POST /api/razorpay/create-order` re-prices the cart from `src/lib/catalog.ts`, creates the Razorpay order and saves a `pending` order; `POST /api/razorpay/verify-payment` checks the HMAC-SHA256 signature and marks it `paid` / `failed` (idempotent).
3. **Replace the placeholder prices** in `src/lib/catalog.ts` with your real prices, then set `PRICES_CONFIRMED=true` and switch to Live keys. The Figma pages still show their original copy (`₹0.00` on some cards); update it in `src/components/storefront/pages/*.tsx` when prices are final.
4. Recommended before launch: add a Razorpay webhook (`payment.captured`) so orders are still marked paid if a customer closes the tab right after paying (not included).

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
- **Vercel / serverless**: local disk is not persistent, so use a hosted libSQL/Turso database (`DATABASE_URI=libsql://…` + `DATABASE_AUTH_TOKEN`) and configure cloud storage for media.
- Set the env vars in your host's dashboard, never in the repository.

## Images
All files in `public/assets/` are real images. The product and hero photos currently come from the supplied `melt-culture-site/images` set (screenshot-resolution crops): to upgrade one, overwrite the file in `public/assets/` with your high-res version under the **same filename**. `pnpm check:assets` fails if a Git LFS pointer stub sneaks back in.

## Routes
`/`, `/shop`, `/christmas`, `/gifting`, `/collectibles`, `/flora-fauna`, `/edible-illusions`, `/spooky-goth`, `/indian-festivities`, `/our-pov`. `/shop-all`, `/flora-and-fauna` and `/spooky-and-goth` redirect to them.

## What was added or changed
New: `src/lib/catalog.ts`, `src/lib/contact.ts`, `src/collections/Orders.ts`, `src/migrations/`, `src/app/api/razorpay/*`, `src/components/storefront/{bag.ts,BagCheckout.tsx,bag.css}`, `scripts/check-assets.mjs`, `.env.example`.
Edited: `StorefrontApp.tsx` (bag wiring), `payload.config.ts` (Orders, optional standalone DB), `next.config.ts` (route aliases), `package.json`.
Untouched: `styles.css`, the 10 page components, `SmallScreenExperience.tsx`.
