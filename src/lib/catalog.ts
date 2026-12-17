/**
 * Product catalog + prices (INR). SINGLE SOURCE OF TRUTH for charging:
 * the checkout API re-prices every order from this file and never trusts browser prices.
 *
 * !! PRICES BELOW ARE PLACEHOLDERS (carried over from the HTML build). Replace them with your
 * !! real prices, then set PRICES_CONFIRMED=true before accepting live (rzp_live_) payments.
 */
export type Product = { id: string; name: string; priceInr: number; image?: string; aliases?: string[] }

export const MAX_QTY = 20
export const CATALOG_PRICES_CONFIRMED = process.env.NEXT_PUBLIC_PRICES_CONFIRMED !== 'false'

export const catalog: Product[] = [
  { id: 'baked-unbothered', name: 'Baked & Unbothered', priceInr: 899, image: '/assets/cf6cc025696d5ea4.png' },
  { id: 'forest-gossip', name: 'Forest Gossip', priceInr: 1099, image: '/assets/693ff608a1fa66df.png' },
  { id: 'ice-ice-maybe', name: 'Ice Ice Maybe', priceInr: 1299, image: '/assets/125a262fa20c1344.png' },
  { id: 'santas-nepo-baby', name: 'Santa’s Nepo Baby', priceInr: 1399, image: '/assets/6e79e0113047de30.png' },
  { id: 'oh-deer-santa', name: 'Oh, deer Santa', priceInr: 1299, image: '/assets/ed1ee7bbb713a652.png' },
  { id: 'santa-after-hours', name: 'Santa after hours', priceInr: 1199, image: '/assets/5f69d5bf3e70488b.png' },
  { id: 'chai-biscuit-duo', name: 'Chai & Biscuit Soy Wax Candle Duo', priceInr: 749, image: '/assets/0b6d3fc7aa9d13b6.png' },
  { id: 'berry-coded', name: 'Berry Coded Artisan Soy Wax Dessert Candle', priceInr: 999, image: '/assets/955038f57b059f74.png', aliases: ['Mixed Berry Bowl'] },
  { id: 'lemongrass-succulent', name: 'Lemongrass Succulent Botanical Candle Bowl', priceInr: 1199, image: '/assets/7d85385abb0b7139.png' },
  { id: 'mithai-gift-box', name: 'Mithai-Inspired Festive Soy Wax Candle Gift Box', priceInr: 1499, image: '/assets/7de33811c73018ee.png' },
  { id: 'raspberry-dessert', name: 'Raspberry Soy Wax Dessert Candle', priceInr: 999, image: '/assets/ab4e5df43897d336.png' },
  { id: 'jalebi-dessert', name: 'Jalebi Soy Wax Dessert Candle', priceInr: 899, image: '/assets/18f50a27adc15bc1.png' },
  { id: 'green-botanical', name: 'Green Botanical Candle Bowl', priceInr: 1199, image: '/assets/7d85385abb0b7139.png' },
  { id: 'violet-botanical', name: 'Violet Botanical Candle Bowl', priceInr: 1199, image: '/assets/a5aeb77c081bcc7e.png' },
  { id: 'pink-botanical', name: 'Pink Botanical Candle Bowl', priceInr: 1199, image: '/assets/a824851da17c3cab.png' },
  { id: 'blue-botanical', name: 'Blue Botanical Candle Bowl', priceInr: 1199, image: '/assets/ef6b7e3306b5b824.png' },
  { id: 'pumpkin-duo', name: 'Pumpkin Duo Candle Bowl', priceInr: 1099, image: '/assets/cdb8095e9720f05a.png' },
  { id: 'ghost-bowl', name: 'The Ghost Candle Bowl', priceInr: 1099, image: '/assets/159c7115eb7b3bdf.png' },
  { id: 'autumn-pumpkin', name: 'Autumn Pumpkin Candle Bowl', priceInr: 1099, image: '/assets/e3a42535972bb405.png' },
  { id: 'halloween-04', name: 'Halloween candle 04', priceInr: 999, image: '/assets/d4aa9a64bebe6365.png', aliases: ['Halloween Candle'] },
  { id: 'character-piece', name: 'The character piece', priceInr: 1299, image: '/assets/8647dfdd53dda9f4.png' },
  { id: 'story-bowl', name: 'The story bowl', priceInr: 1199, image: '/assets/8647dfdd53dda9f4.png' },
  { id: 'mithai-bowls', name: 'Mithai-inspired bowls', priceInr: 1299, image: '/assets/0a3cf2e169737473.png' },
  { id: 'celebration-box', name: 'The celebration box', priceInr: 1599, image: '/assets/0a3cf2e169737473.png' },
]

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const byName = new Map<string, Product>()
for (const p of catalog) for (const n of [p.name, ...(p.aliases ?? [])]) byName.set(norm(n), p)
const byId = new Map(catalog.map((p) => [p.id, p]))

export const findProduct = (name?: string) => (name ? byName.get(norm(name)) : undefined)
export function findProductInText(...values: Array<string | undefined>): Product | undefined {
  const text = norm(values.filter(Boolean).join(' '))
  if (!text) return undefined

  return [...catalog]
    .sort((a, b) => b.name.length - a.name.length)
    .find((product) => [product.name, ...(product.aliases ?? [])].some((name) => {
      const normalizedName = norm(name)
      return text.includes(normalizedName)
    }))
}
export const findById = (id: string) => byId.get(id)
export const formatInr = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const formatCatalogPrice = (n: number) =>
  `${formatInr(n)}${CATALOG_PRICES_CONFIRMED ? '' : ' · Preview'}`

export type PricedLine = { productId: string; name: string; unitPrice: number; quantity: number; lineTotal: number }

/** Re-prices a cart from the catalog. Returns an error string for unknown ids / bad quantities. */
export function priceCart(
  items: unknown,
): { ok: true; lines: PricedLine[]; subtotal: number } | { ok: false; error: string } {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) return { ok: false, error: 'Your bag is empty.' }
  const merged = new Map<string, number>()
  for (const it of items) {
    const id = typeof it?.id === 'string' ? it.id : ''
    const q = Number(it?.quantity)
    if (!byId.has(id) || !Number.isInteger(q) || q < 1 || q > MAX_QTY) return { ok: false, error: 'Your bag contains an item we could not verify.' }
    merged.set(id, Math.min(MAX_QTY, (merged.get(id) ?? 0) + q))
  }
  const lines = [...merged].map(([id, quantity]) => {
    const p = byId.get(id)!
    return { productId: id, name: p.name, unitPrice: p.priceInr, quantity, lineTotal: p.priceInr * quantity }
  })
  return { ok: true, lines, subtotal: lines.reduce((s, l) => s + l.lineTotal, 0) }
}
