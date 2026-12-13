import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { profileSchema, managedIdentityIds, managedProfileSchema, validateManagedAvatarPath, editableIdentityIds } from '@/lib/account';
import { z } from 'zod';
import { sportSurveySchema } from '@/lib/discovery';

export const getAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [profile, preferences, identities, managedProfiles] = await Promise.all([
    context.supabase.from('profiles').select('*').eq('id',context.userId).single(),
    context.supabase.from('member_preferences').select('*').eq('user_id',context.userId).single(),
    context.supabase.from('managed_identities').select('*').eq('owner_id',context.userId).neq('id','zhen-wei'),
    context.supabase.from('managed_identity_profiles').select('identity_id,name'),
  ]);
  if (profile.error || preferences.error || identities.error || managedProfiles.error) throw new Error('Your account could not be loaded. Please try again.');
  let avatar = '';
  if (profile.data.avatar_path) {
    const result = await context.supabase.storage.from('member-media').createSignedUrl(profile.data.avatar_path,3600);
    if (!result.error) avatar = result.data.signedUrl;
  }
  return { profile: profile.data, preferences: preferences.data, identities: identities.data.map(i=>({...i,name:managedProfiles.data?.find(p=>p.identity_id===i.id)?.name??i.name})), avatar };
});
export const updateProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => profileSchema.parse(input)).handler(async ({ data, context }) => {
  if (data.avatar_path && !data.avatar_path.startsWith(`${context.userId}/`)) throw new Error('This photo does not belong to you.');
  if (data.avatar_path) {
    const check = await context.supabase.storage.from('member-media').createSignedUrl(data.avatar_path, 60);
    if (check.error) throw new Error('This photo could not be found. Please upload it again.');
  }
  const { sports, content_interests, skills, availability, ...profile } = data;
  const prefs = await context.supabase.from('member_preferences').upsert({ user_id: context.userId, sports, content_interests, skills, availability, updated_at: new Date().toISOString() });
  if (prefs.error) throw new Error('Your interests could not be saved. Please try again.');
   const saved = await context.supabase.from('profiles').update({ ...profile, onboarding_complete: true, updated_at: new Date().toISOString() }).eq('id', context.userId).select('id').single();
   if (saved.error) throw new Error('Your profile could not be saved.');
  return { success: true };
});
export const authorizeIdentity = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ id: z.enum(managedIdentityIds) }).parse(input)).handler(async ({ data, context }) => {
  const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (admin.error || !admin.data) throw new Error('You cannot use this identity.');
  const identity = await context.supabase.from('managed_identities').select('*').eq('owner_id',context.userId).eq('id',data.id).single();
  if (identity.error || !identity.data) throw new Error('You cannot use this identity.');
  return identity.data;
});
export const getManagedProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ id: z.enum(editableIdentityIds) }).parse(input)).handler(async ({ data, context }) => {
  const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (admin.error || !admin.data) throw new Error('You cannot edit this identity.');
  const identity = await context.supabase.from('managed_identities').select('id,name').eq('owner_id',context.userId).eq('id',data.id).single();
  if (identity.error || !identity.data) throw new Error('You cannot edit this identity.');
  const result = await context.supabase.from('managed_identity_profiles').select('*').eq('identity_id',data.id).maybeSingle();
  if (result.error) throw new Error('This profile could not be loaded.');
  let avatar = '';
  if (result.data?.avatar_path) {
    const signed = await context.supabase.storage.from('member-media').createSignedUrl(result.data.avatar_path,3600);
    if (!signed.error) avatar = signed.data.signedUrl;
  }
  return { profile:result.data, avatar };
});
export const updateManagedProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => managedProfileSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (admin.error || !admin.data) throw new Error('You cannot edit this identity.');
  const identity = await context.supabase.from('managed_identities').select('id').eq('owner_id',context.userId).eq('id',data.identity_id).single();
  if (identity.error || !identity.data) throw new Error('You cannot edit this identity.');
  if (!validateManagedAvatarPath(data.avatar_path,context.userId,data.identity_id)) throw new Error('This photo does not belong to this identity.');
  if (data.avatar_path) {
    const check = await context.supabase.storage.from('member-media').createSignedUrl(data.avatar_path, 60);
    if (check.error) throw new Error('This photo could not be found. Please upload it again.');
  }
  const result = await context.supabase.from('managed_identity_profiles').upsert({...data,updated_at:new Date().toISOString()}).select('identity_id').single();
  if (result.error) throw new Error('This profile could not be saved.');
  return { success:true };
});
// Details page About editing: personal bio, or a managed identity the verified admin owns.
export const updateAbout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ id: z.string().min(1).max(100), bio: z.string().trim().max(1500) }).strict().parse(input)).handler(async ({ data, context }) => {
  if (data.id === context.userId) {
    const r = await context.supabase.from('profiles').update({ bio: data.bio, updated_at: new Date().toISOString() }).eq('id', context.userId).select('id').single();
    if (r.error) throw new Error('Your About could not be saved.');
    return { success: true };
  }
  if (!editableIdentityIds.some(i => i === data.id)) throw new Error('You cannot edit this profile.');
  const admin = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (admin.error || !admin.data) throw new Error('You cannot edit this profile.');
  const identity = await context.supabase.from('managed_identities').select('id,name').eq('owner_id',context.userId).eq('id',data.id).single();
  if (identity.error || !identity.data) throw new Error('You cannot edit this profile.');
  const existing = await context.supabase.from('managed_identity_profiles').select('identity_id').eq('identity_id', data.id).maybeSingle();
  const r = existing.data
    ? await context.supabase.from('managed_identity_profiles').update({ bio: data.bio, updated_at: new Date().toISOString() }).eq('identity_id', data.id).select('identity_id').single()
    : await context.supabase.from('managed_identity_profiles').insert({ identity_id: data.id, name: identity.data.name, label: data.id === 'lin-yu' || data.id === 'jia-xin' ? 'athlete' : 'club', bio: data.bio, location: '', avatar_path: '' }).select('identity_id').single();
  if (r.error) throw new Error('This About could not be saved.');
  return { success: true };
});
/** "Don't remind me": stops the survey from opening by itself; it stays available from Settings. */
export const dismissSportSurvey = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await context.supabase.from('member_preferences').update({ sport_survey_dismissed: true, updated_at: new Date().toISOString() }).eq('user_id', context.userId);
  if (r.error) throw new Error('Your choice could not be saved. Please try again.');
  return { success: true };
});
export const saveSportSurvey = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => sportSurveySchema.parse(input)).handler(async ({ data, context }) => {
  const current = await context.supabase.from('member_preferences').select('skills').eq('user_id', context.userId).maybeSingle();
  const kept = current.data?.skills && typeof current.data.skills === 'object' && !Array.isArray(current.data.skills) ? current.data.skills : {};
  // Levels already set in Edit Profile for the chosen sports stay unless the survey gives a new one.
  const skills = Object.fromEntries(data.sports.map(s => [s, data.skills[s] ?? (kept as Record<string, unknown>)[s] ?? 'beginner'])) as Record<string, string>;
  const now = new Date().toISOString();
  const prefs = await context.supabase.from('member_preferences').upsert({ user_id: context.userId, sports: data.sports, skills, sport_survey_at: now, sport_survey_dismissed: false, updated_at: now });
  if (prefs.error) throw new Error('Your answers could not be saved. Please try again.');
  if (data.location) {
    const saved = await context.supabase.from('profiles').update({ location: data.location, updated_at: now }).eq('id', context.userId);
    if (saved.error) throw new Error('Your city could not be saved. Please try again.');
  }
  return { success: true };
});
