import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { clubIdSchema, clubMessageSchema, clubSettingsSchema, forumDeleteSchema, forumPostSchema, joinSchema, reviewMemberSchema, validForumPhoto } from '@/lib/club-chat';
import { isMemberClubId } from '@/lib/member-clubs';
import { findMerchant } from '@/lib/catalog';

type Msg = { id: string; name: string; mine: boolean; content: string; createdAt: string };
type Person = { id: string; name: string; status: 'approved' | 'pending' };

export const loadClubChat = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const [mine, settings, role] = await Promise.all([
    db.from('club_members').select('status').eq('club_id', data.clubId).eq('user_id', context.userId).maybeSingle(),
    db.from('club_settings').select('join_mode,members_public').eq('club_id', data.clubId).maybeSingle(),
    db.rpc('is_club_manager', { _club: data.clubId }),
  ]);
  if (mine.error || settings.error) throw new Error('Club could not be loaded.');
  const manager = role.data === true;
  const joinMode = (settings.data?.join_mode ?? 'open') as 'open' | 'approval';
  const membersPublic = settings.data?.members_public ?? true;
  const status = (mine.data?.status ?? null) as 'approved' | 'pending' | null;
  const base = { status, manager, joinMode, membersPublic, members: 0, messages: [] as Msg[], people: [] as Person[] };
  if (status !== 'approved' && !manager) return base;
  const [rows, msgs] = await Promise.all([
    db.from('club_members').select('user_id,status').eq('club_id', data.clubId).limit(500),
    status === 'approved' ? db.from('club_messages').select('id,user_id,content,created_at').eq('club_id', data.clubId).order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [], error: null }),
  ]);
  if (rows.error || msgs.error) throw new Error('Group chat could not be loaded.');
  const ids = [...new Set([...(rows.data ?? []).map(r => r.user_id), ...(msgs.data ?? []).map(m => m.user_id)])];
  const profiles = ids.length ? await db.from('profiles').select('id,name').in('id', ids) : { data: [], error: null };
  if (profiles.error) throw new Error('Member names could not be loaded.');
  const names = new Map((profiles.data ?? []).map(p => [p.id, p.name]));
  const people = (rows.data ?? []).filter(r => manager || r.status === 'approved').map(r => ({ id: r.user_id, name: names.get(r.user_id) || 'Member', status: r.status as Person['status'] }));
  return { ...base, members: people.filter(p => p.status === 'approved').length, people, messages: (msgs.data ?? []).reverse().map(m => ({ id: m.id, name: names.get(m.user_id) || 'Member', mine: m.user_id === context.userId, content: m.content, createdAt: m.created_at })) };
});

export const setClubMembership = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => joinSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  if (data.join && isMemberClubId(data.clubId)) { const c = await db.from('member_clubs').select('id').eq('id', data.clubId).maybeSingle(); if (!c.data) throw new Error('This club no longer exists.'); }
  const r = data.join
    ? await db.from('club_members').upsert({ club_id: data.clubId, user_id: context.userId }, { onConflict: 'club_id,user_id', ignoreDuplicates: true })
    : await db.from('club_members').delete().eq('club_id', data.clubId).eq('user_id', context.userId);
  if (r.error) throw new Error('Membership could not be updated.');
  return { ok: true };
});

export const sendClubMessage = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubMessageSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from('club_messages').insert({ club_id: data.clubId, user_id: context.userId, content: data.content });
  if (r.error) throw new Error('Join the club to post in its group chat.');
  return { ok: true };
});

export const saveClubSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubSettingsSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from('club_settings').upsert({ club_id: data.clubId, join_mode: data.joinMode, members_public: data.membersPublic, updated_at: new Date().toISOString() });
  if (r.error) throw new Error('Only club managers can change these settings.');
  return { ok: true };
});

export const reviewClubMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => reviewMemberSchema.parse(i)).handler(async ({ data, context }) => {
  const q = context.supabase.from('club_members');
  const r = data.approve
    ? await q.update({ status: 'approved' }).eq('club_id', data.clubId).eq('user_id', data.userId).select('user_id')
    : await q.delete().eq('club_id', data.clubId).eq('user_id', data.userId).select('user_id');
  if (r.error || !r.data?.length) throw new Error('Only club managers can review members.');
  return { ok: true };
});

export const loadClubForum = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase;
  const [posts, role] = await Promise.all([
    db.from('club_posts').select('id,user_id,title,body,announcement,created_at,photos').eq('club_id', data.clubId).order('announcement', { ascending: false }).order('created_at', { ascending: false }).limit(100),
    db.rpc('is_club_manager', { _club: data.clubId }),
  ]);
  if (posts.error) throw new Error('Forum could not be loaded.');
  const ids = [...new Set((posts.data ?? []).map(p => p.user_id))];
  const profiles = ids.length ? await db.from('profiles').select('id,name').in('id', ids) : { data: [], error: null };
  const names = new Map((profiles.data ?? []).map(p => [p.id, p.name]));
  const manager = role.data === true;
  return await Promise.all((posts.data ?? []).map(async p => {
    const paths = p.photos.filter(path => validForumPhoto(path, p.user_id, data.clubId));
    const signed = paths.length ? await db.storage.from('member-media').createSignedUrls(paths, 300) : null;
    if (signed?.error) throw new Error('Forum photos could not be loaded.');
    return { id: p.id, name: names.get(p.user_id) || 'Member', title: p.title, body: p.body, announcement: p.announcement, createdAt: p.created_at, canDelete: manager || p.user_id === context.userId, photos: (signed?.data ?? []).flatMap(photo => photo.signedUrl ? [photo.signedUrl] : []) };
  }));
});

export const createForumPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumPostSchema.parse(i)).handler(async ({ data, context }) => {
  if (data.photos.some(path => !validForumPhoto(path, context.userId, data.clubId))) throw new Error('Invalid forum photo.');
  const [membership, manager] = await Promise.all([
    context.supabase.rpc('is_club_member', { _club: data.clubId }),
    context.supabase.rpc('is_club_manager', { _club: data.clubId }),
  ]);
  if (membership.data !== true && manager.data !== true) throw new Error('Join the club to post in its forum.');
  for (const path of data.photos) {
    const object = await context.supabase.storage.from('member-media').download(path);
    if (object.error || !object.data?.size || !['image/jpeg', 'image/png', 'image/webp'].includes(object.data.type)) throw new Error('Upload a valid forum photo before posting.');
  }
  const r = await context.supabase.from('club_posts').insert({ club_id: data.clubId, user_id: context.userId, title: data.title, body: data.body, announcement: data.announcement, photos: data.photos });
  if (r.error) throw new Error('Join the club to post in its forum.');
  return { ok: true };
});

export const deleteForumPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from('club_posts').delete().eq('id', data.postId).eq('club_id', data.clubId);
  if (r.error) throw new Error('Post could not be removed.');
  return { ok: true };
});

export const loadMyClubs = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await context.supabase.from('club_members').select('club_id,status,joined_at').eq('user_id', context.userId).order('joined_at', { ascending: false });
  if (r.error) throw new Error('Your communities could not be loaded.');
  const ids = (r.data ?? []).map(m => m.club_id).filter(isMemberClubId);
  const created = ids.length ? await context.supabase.from('member_clubs').select('id,name,kind,region,owner_id').in('id', ids) : { data: [], error: null };
  if (created.error) throw new Error('Your communities could not be loaded.');
  return (r.data ?? []).flatMap(m => {
    const club = findMerchant(m.club_id) ?? created.data?.find(c => c.id === m.club_id);
    if (!club) return [];
    const managed = 'owner_id' in club && club.owner_id === context.userId;
    return [{ clubId: m.club_id, status: m.status as 'approved' | 'pending', managed, club: { name: club.name, kind: club.kind, region: club.region, image: 'image' in club ? club.image : undefined } }];
  }).sort((a, b) => Number(b.managed) - Number(a.managed));
});
