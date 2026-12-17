import { NextResponse } from 'next/server'
import Razorpay from 'razorpay'
import { getPayloadClient } from '@/lib/payload'
import { priceCart } from '@/lib/catalog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })
const errorCode = (error: unknown) => {
  if (!error || typeof error !== 'object') return undefined
  const value = error as { statusCode?: unknown; error?: { code?: unknown } }
  return {
    statusCode: typeof value.statusCode === 'number' ? value.statusCode : undefined,
    code: typeof value.error?.code === 'string' ? value.error.code : undefined,
  }
}

export async function POST(req: Request) {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) return fail('Online payments are not configured yet. Please contact the site owner.', 503)
  // Safety net: never take live money against placeholder catalog prices.
  if (keyId.startsWith('rzp_live_') && process.env.PRICES_CONFIRMED !== 'true') {
    return fail('Live payments are disabled until catalog prices are confirmed (set PRICES_CONFIRMED=true).', 503)
  }

  const body = await req.json().catch(() => null)
  if (!body) return fail('Invalid request.')

  const priced = priceCart(body.items)
  if (!priced.ok) return fail(priced.error)

  const phone = str(body.customer?.phone, 20).replace(/[\s()-]/g, '').replace(/^(\+?91|0)/, '')
  const customer = { name: str(body.customer?.name, 100), email: str(body.customer?.email, 150).toLowerCase(), phone }
  const s = body.shipping ?? {}
  const shippingAddress = {
    line1: str(s.line1), line2: str(s.line2), city: str(s.city, 80), state: str(s.state, 80),
    postalCode: str(s.postalCode, 6), country: 'India',
  }
  if (customer.name.length < 2) return fail('Please enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return fail('Please enter a valid email address.')
  if (!/^[6-9]\d{9}$/.test(customer.phone)) return fail('Please enter a valid 10-digit Indian mobile number.')
  if (shippingAddress.line1.length < 5 || shippingAddress.city.length < 2 || shippingAddress.state.length < 2) return fail('Please complete your shipping address.')
  if (!/^\d{6}$/.test(shippingAddress.postalCode)) return fail('Please enter a valid 6-digit PIN code.')

  const amountPaise = priced.subtotal * 100
  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret })
  let rzpOrder
  try {
    rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `mc_${Date.now().toString(36)}`,
      notes: { customer: customer.name, phone: customer.phone },
    })
  } catch (error) {
    const details = errorCode(error)
    console.error('[razorpay] order creation failed', details)
    if (details?.statusCode === 401) {
      return fail('Razorpay rejected the API credentials. Check that the key ID and secret are a matching pair for the same Razorpay mode.', 502)
    }
    return fail('Razorpay could not create the payment order. Check that API orders are enabled for this Razorpay account, then retry.', 502)
  }

  try {
    const payload = await getPayloadClient()
    const order = await payload.create({
      collection: 'orders',
      overrideAccess: true,
      data: {
        status: 'pending', currency: 'INR', amount: priced.subtotal, amountPaise, customer, shippingAddress,
        items: priced.lines, razorpayOrderId: rzpOrder.id,
      },
    })
    return NextResponse.json({ orderId: rzpOrder.id, amount: amountPaise, currency: 'INR', keyId, orderNumber: order.orderNumber })
  } catch (error) {
    console.error('[razorpay] local order save failed', errorCode(error))
    return fail('The payment service created an order, but the store could not save it. Please contact the store before retrying.', 503)
  }
}
