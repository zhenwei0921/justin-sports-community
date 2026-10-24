import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { profileSchema, managedIdentityIds } from '@/lib/account';
import { z } from 'zod';

export const getAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [profile, preferences, identities] = await Promise.all([
    context.supabase.from('profiles').select('*').eq('id',context.userId).single(),
    context.supabase.from('member_preferences').select('*').eq('user_id',context.userId).single(),
    context.supabase.from('managed_identities').select('*').eq('owner_id',context.userId),
  ]);
  if (profile.error || preferences.error || identities.error) throw new Error('Your account could not be loaded. Please try again.');
  let avatar = '';
  if (profile.data.avatar_path) {
    const result = await context.supabase.storage.from('member-media').createSignedUrl(profile.data.avatar_path,3600);
    if (!result.error) avatar = result.data.signedUrl;
  }
  return { profile: profile.data, preferences: preferences.data, identities: identities.data, avatar };
});
export const updateProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => profileSchema.parse(input)).handler(async ({ data, context }) => {
  if (data.avatar_path && !data.avatar_path.startsWith(`${context.userId}/`)) throw new Error('This photo does not belong to you.');
  const { sports, content_interests, skills, availability, ...profile } = data;
  const prefs = await context.supabase.from('member_preferences').upsert({ user_id: context.userId, sports, content_interests, skills, availability, updated_at: new Date().toISOString() });
  if (prefs.error) throw new Error('Your interests could not be saved. Please try again.');
   const saved = await context.supabase.from('profiles').update({ ...profile, onboarding_complete: true, updated_at: new Date().toISOString() }).eq('id', context.userId).select('id').single();
   if (saved.error) throw new Error('Your profile could not be saved.');
  return { success: true };
});
export const authorizeIdentity = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ id: z.enum(managedIdentityIds) }).parse(input)).handler(async ({ data, context }) => {
  const identity = await context.supabase.from('managed_identities').select('*').eq('owner_id',context.userId).eq('id',data.id).single();
  if (identity.error || !identity.data) throw new Error('You cannot use this identity.');
  return identity.data;
});