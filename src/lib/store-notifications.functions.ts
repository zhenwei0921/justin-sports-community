import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const listMyStoreNotifications = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ audience: z.enum(['buyer','seller']).default('buyer') }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const result = await db.from('store_order_notifications')
      .select('id,order_id,order_number,order_status,title,message,read_at,created_at')
      .eq('user_id', context.userId)
      .eq('recipient_role', data.audience)
      .order('created_at', { ascending: false })
      .limit(100);
    if (result.error) throw new Error('Store notifications could not be loaded.');
    return result.data ?? [];
  });

export const markMyStoreNotificationRead = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const result = await db.from('store_order_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', data.id)
      .eq('user_id', context.userId)
      .is('read_at', null)
      .select('id')
      .maybeSingle();
    if (result.error) throw new Error('This notification could not be marked as read.');
    return { ok: true };
  });
