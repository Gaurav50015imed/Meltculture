import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return fail('Online payments are not configured.', 503)

  const body = await req.json().catch(() => null)
  const orderId = typeof body?.razorpay_order_id === 'string' ? body.razorpay_order_id : ''
  const paymentId = typeof body?.razorpay_payment_id === 'string' ? body.razorpay_payment_id : ''
  const signature = typeof body?.razorpay_signature === 'string' ? body.razorpay_signature : ''
  if (!orderId || !paymentId || !signature) return fail('Missing payment details.')

  const payload = await getPayloadClient()
  const found = await payload.find({ collection: 'orders', where: { razorpayOrderId: { equals: orderId } }, limit: 1, overrideAccess: true })
  const order = found.docs[0]
  if (!order) return fail('Order not found.', 404)
  if (order.status === 'paid') return NextResponse.json({ ok: true, orderNumber: order.orderNumber, paymentId: order.razorpayPaymentId })

  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b)

  await payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: true,
    data: valid
      ? { status: 'paid', razorpayPaymentId: paymentId, paidAt: new Date().toISOString() }
      : { status: 'failed', razorpayPaymentId: paymentId, failureReason: 'Signature verification failed' },
  })
  if (!valid) return fail('Payment could not be verified.', 400)
  return NextResponse.json({ ok: true, orderNumber: order.orderNumber, paymentId })
}
