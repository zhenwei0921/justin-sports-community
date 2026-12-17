import { createFileRoute } from '@tanstack/react-router';

async function verifyStripeSignature(payload: string, header: string, secret: string) {
  const parts = header.split(',').map(part => part.split('='));
  const timestamp = parts.find(([key]) => key === 't')?.[1];
  const signatures = parts.filter(([key]) => key === 'v1').flatMap(([, value]) => value ? [value] : []);
  if (!timestamp || !signatures.length || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = [...new Uint8Array(signed)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return signatures.some(signature => {
    if (signature.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    return diff === 0;
  });
}

export const Route = createFileRoute('/api/stripe/webhook')({
  server: { handlers: { POST: async ({ request }) => {
    const secret = process.env['STRIPE_WEBHOOK_SECRET'];
    if (!secret) return new Response('Stripe webhook is not configured.', { status: 503 });
    const signature = request.headers.get('stripe-signature') || '';
    const rawBody = await request.text();
    if (!await verifyStripeSignature(rawBody, signature, secret)) {
      return new Response('Invalid Stripe signature.', { status: 400 });
    }
    let event: any;
    try { event = JSON.parse(rawBody); } catch { return new Response('Invalid event payload.', { status: 400 }); }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const db = supabaseAdmin as any;
    const session = event.data?.object;
    const orderIds = String(session?.metadata?.order_ids || '').split(',').filter(Boolean);
    if (event.type === 'checkout.session.completed' && session?.payment_status === 'paid' && orderIds.length) {
      const result = await db.from('store_orders').update({
        status: 'Paid',
        stripe_payment_intent_id: typeof session.payment_intent === 'string' ? session.payment_intent : null,
        paid_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).in('id', orderIds).eq('buyer_id', session.metadata.buyer_id).eq('stripe_checkout_session_id', session.id).eq('status', 'Pending payment');
      if (result.error) return new Response('Could not update paid orders.', { status: 500 });
    } else if (event.type === 'checkout.session.expired' && orderIds.length) {
      const pending = await db.from('store_orders')
        .select('items,stock_reservation_key')
        .in('id', orderIds).eq('buyer_id', session.metadata.buyer_id)
        .eq('stripe_checkout_session_id', session.id).eq('status', 'Pending payment');
      if (pending.error) return new Response('Could not load expired orders.', { status: 500 });
      // Reservation release is idempotent, so retries cannot inflate stock.
      for (const order of pending.data ?? []) {
        const key = order.stock_reservation_key;
        if (!key) continue;
        const quantities = new Map<string, number>();
        for (const item of Array.isArray(order.items) ? order.items : []) {
          if (typeof item?.productId === 'string' && Number.isInteger(item?.quantity) && item.quantity > 0) {
            quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
          }
        }
        for (const productId of quantities.keys()) {
          const released = await db.rpc('release_shop_product_stock', { p_product_id: productId, p_reservation_key: key });
          if (released.error) return new Response('Could not release expired inventory.', { status: 500 });
        }
      }
      const result = await db.from('store_orders').update({ status: 'Cancelled', updated_at: new Date().toISOString() })
        .in('id', orderIds).eq('buyer_id', session.metadata.buyer_id).eq('stripe_checkout_session_id', session.id).eq('status', 'Pending payment');
      if (result.error) return new Response('Could not expire orders.', { status: 500 });
    } else if ((event.type === 'refund.updated' || event.type === 'refund.created') && session?.payment_intent) {
      const status = session.status;
      const nextStatus = status === 'succeeded' ? 'Refunded' : status === 'failed' || status === 'canceled' ? 'Paid' : 'Refund pending';
      const result = await db.from('store_orders').update({
        refund_status: status,
        status: nextStatus,
        refunded_at: status === 'succeeded' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq('stripe_payment_intent_id', session.payment_intent).eq('refund_id', session.id);
      if (result.error) return new Response('Could not update refund status.', { status: 500 });
    }
    return Response.json({ received: true });
  } } },
});
