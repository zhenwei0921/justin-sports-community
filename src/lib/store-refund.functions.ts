import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Buyer-requested full refund for an eligible paid order. Stripe remains the source of truth. */
export const requestStoreOrderRefund = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderNumber: z.string().trim().min(1).max(40) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const db = supabaseAdmin as any;
    const found = await db.from('store_orders')
      .select('id,order_number,buyer_id,status,stripe_payment_intent_id,refund_id')
      .eq('order_number', data.orderNumber).eq('buyer_id', context.userId).maybeSingle();
    if (found.error || !found.data) throw new Error('This order was not found.');
    const order = found.data;
    if (order.status !== 'Paid' || !order.stripe_payment_intent_id) {
      throw new Error('Only paid orders that have not entered fulfilment can be refunded here.');
    }
    if (order.refund_id) throw new Error('A refund has already been requested for this order.');
    const secret = process.env['STRIPE_SECRET_KEY'];
    if (!secret) throw new Error('Stripe is not configured.');
    const body = new URLSearchParams({ payment_intent: order.stripe_payment_intent_id });
    const response = await fetch('https://api.stripe.com/v1/refunds', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': `justin-refund-${order.id}`,
      },
      body,
    });
    const refund = await response.json() as any;
    if (!response.ok) throw new Error(refund?.error?.message || 'Stripe could not process the refund request.');
    const saved = await db.from('store_orders').update({
      refund_id: refund.id,
      refund_status: refund.status || 'pending',
      status: refund.status === 'succeeded' ? 'Refunded' : 'Refund pending',
      refunded_at: refund.status === 'succeeded' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq('id', order.id).eq('buyer_id', context.userId).eq('status', 'Paid')
      .select('order_number,status,refund_status').maybeSingle();
    if (saved.error || !saved.data) throw new Error('Refund was created but the order status could not be synchronized. Contact JustIn support with your order number.');
    return saved.data;
  });
