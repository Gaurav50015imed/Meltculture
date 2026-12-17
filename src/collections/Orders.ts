import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

/** Razorpay orders. Created/updated only by the server (local API); readable only by admins. */
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: { useAsTitle: 'orderNumber', defaultColumns: ['orderNumber', 'status', 'amount', 'customer', 'createdAt'] },
  access: { create: () => false, read: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.orderNumber) data.orderNumber = `MC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
        return data
      },
    ],
  },
  fields: [
    { name: 'orderNumber', type: 'text', unique: true, index: true, admin: { readOnly: true } },
    { name: 'status', type: 'select', defaultValue: 'pending', required: true, index: true, options: ['pending', 'paid', 'failed'] },
    { name: 'currency', type: 'text', defaultValue: 'INR', admin: { readOnly: true } },
    { name: 'amount', type: 'number', required: true, admin: { description: 'Total in INR (rupees)' } },
    { name: 'amountPaise', type: 'number', required: true, admin: { description: 'Amount sent to Razorpay (paise)' } },
    {
      name: 'customer',
      type: 'group',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text', required: true },
      ],
    },
    {
      name: 'shippingAddress',
      type: 'group',
      fields: [
        { name: 'line1', type: 'text', required: true },
        { name: 'line2', type: 'text' },
        { name: 'city', type: 'text', required: true },
        { name: 'state', type: 'text', required: true },
        { name: 'postalCode', type: 'text', required: true },
        { name: 'country', type: 'text', defaultValue: 'India' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'productId', type: 'text', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'unitPrice', type: 'number', required: true },
        { name: 'quantity', type: 'number', required: true },
        { name: 'lineTotal', type: 'number', required: true },
      ],
    },
    { name: 'razorpayOrderId', type: 'text', unique: true, index: true },
    { name: 'razorpayPaymentId', type: 'text', index: true },
    { name: 'paidAt', type: 'date' },
    { name: 'failureReason', type: 'text' },
  ],
}
