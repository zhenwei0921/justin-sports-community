import { canUploadLibraryPhoto, includeLibraryPhoto } from '@/lib/club-library';
import { z } from 'zod';
import { arenaEvents } from '@/lib/catalog';
import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { clubIdSchema, clubChatSchema, clubChannelSchema, clubChannelDeleteSchema, channelSince, clubMessageSchema, clubSettingsSchema, forumDeleteSchema, forumPostSchema, forumReplySchema, forumReplyDeleteSchema, identityOnlySchema, joinSchema, reviewMemberSchema, memberRoleSchema, memberTitleSchema, clubMuteSchema, clubTransferSchema, forumRights, memberBadge, channelRole, canSeeChannel, canCreateChannel, channelMemberSchema, type ChannelRole, validForumPhoto, validClubAttachmentPath } from '@/lib/club-chat';
import { isMemberClubId } from '@/lib/member-clubs';
import { findMerchant } from '@/lib/catalog';
import { resolvePeople } from '@/lib/identity-display';

type Db = SupabaseClient<Database>;
type Msg = { id: string; key: string; name: string; avatar: string; title: string; mine: boolean; content: string; createdAt: string; attachmentUrl: string | null; attachmentKind: string | null; attachmentName: string | null };
type Channel = { id: string; name: string; unread: number; private: boolean; role: ChannelRole };
type Mark = { channel: string; last_read_at: string };
/** Unread count per channel ('' is General) for one identity in one club. */
async function channelUnread(db: Db, clubId: string, identity: string, ids: string[], marks: Mark[], joinedAt: string) {
  return new Map(await Promise.all(ids.map(async id => {
    const q = db.from('club_messages').select('id', { count: 'exact', head: true }).eq('club_id', clubId).neq('sender_key', identity).gt('created_at', channelSince(marks, id, joinedAt));
    const r = await (id ? q.eq('channel_id', id) : q.is('channel_id', null));
    return [id, r.count ?? 0] as const;
  })));
}
type Person = { key: string; name: string; avatar: string; status: 'approved' | 'pending'; role: 'owner' | 'admin' | 'moderator' | 'member'; title: string };

async function authorize(db: Db, identity: string) {
  const r = await db.rpc('can_use_chat_identity', { identity_key: identity });
  if (r.error || !r.data) throw new Error('This identity is unavailable.');
}
async function managerAs(db: Db, clubId: string, identity: string) {
  const r = await db.rpc('is_club_manager_as', { _club: clubId, _key: identity });
  return r.data === true;
}
async function clubOwnerKey(db: Db, clubId: string) {
  const row = await db.from('member_clubs').select('owner_key,owner_id').eq('id', clubId).maybeSingle();
  return row.data ? (row.data.owner_key || row.data.owner_id) : 'justin-sports';
}
/** The channel plus this identity's role in it; the creator only counts when the signed-in account created it. */
async function channelAccess(db: Db, clubId: string, channelId: string, identity: string, userId: string) {
  const [c, me, manager] = await Promise.all([
    db.from('club_channels').select('id,name,private,created_by_key,created_by_user').eq('id', channelId).eq('club_id', clubId).maybeSingle(),
    db.from('club_channel_members').select('role').eq('channel_id', channelId).eq('member_key', identity).eq('user_id', userId).maybeSingle(),
    managerAs(db, clubId, identity),
  ]);
  if (!c.data) throw new Error('This channel is unavailable.');
  return { channel: c.data, manager, role: channelRole(identity, { manager, createdByKey: c.data.created_by_user === userId ? c.data.created_by_key : '', role: me.data?.role }) };
}
async function moderatorAs(db: Db, clubId: string, identity: string) {
  const r = await db.rpc('is_club_moderator_as', { _club: clubId, _key: identity });
  return r.data === true;
}

export const loadClubChat = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubChatSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const [mine, settings, manager] = await Promise.all([
    db.from('club_members').select('status,muted,joined_at').eq('club_id', data.clubId).eq('member_key', data.identity).eq('user_id', context.userId).maybeSingle(),
    db.from('club_settings').select('join_mode,members_public,public_browse,members_can_upload,members_can_host,channels_disabled,members_can_create_channels').eq('club_id', data.clubId).maybeSingle(),
    managerAs(db, data.clubId, data.identity),
  ]);
  if (mine.error || settings.error) throw new Error('Club could not be loaded.');
  const joinMode = (settings.data?.join_mode ?? 'open') as 'open' | 'approval';
  const membersPublic = settings.data?.members_public ?? true;
  const publicBrowse = settings.data?.public_browse ?? false;
  const status = (mine.data?.status ?? (manager ? 'approved' : null)) as 'approved' | 'pending' | null;
  const ownerKey = await clubOwnerKey(db, data.clubId);
  const base = { status, manager, ownerKey, joinMode, membersPublic, publicBrowse, membersCanUpload: settings.data?.members_can_upload ?? true, membersCanHost: settings.data?.members_can_host ?? false, channelsDisabled: settings.data?.channels_disabled ?? false, membersCanCreateChannels: settings.data?.members_can_create_channels ?? false, muted: mine.data?.muted ?? false, members: 0, messages: [] as Msg[], people: [] as Person[], channels: [] as Channel[], channel: '' };
  // Non-members of an open club may see the approved member list; group chat always stays members-only.
  if (status !== 'approved' && !manager && !publicBrowse) return base;
  if (status === 'approved' || manager) await db.rpc('ensure_club_channels', { _club: data.clubId });
  const [rows, chans, marks, chMine] = await Promise.all([
    db.from('club_members').select('member_key,status,role,title,title_style').eq('club_id', data.clubId).order('joined_at').limit(500),
    db.from('club_channels').select('id,name,private,created_by_key,created_by_user').eq('club_id', data.clubId).order('position').order('created_at'),
    db.from('club_chat_reads').select('channel,last_read_at').eq('club_id', data.clubId).eq('member_key', data.identity).eq('user_id', context.userId),
    db.from('club_channel_members').select('channel_id,role').eq('member_key', data.identity).eq('user_id', context.userId),
  ]);
  // Private channels are listed only for the identity that holds a role in them, even when another identity on this account does.
  const chRoles = new Map((chMine.data ?? []).map(r => [r.channel_id, r.role]));
  const visible = (chans.data ?? []).map(c => ({ id: c.id, name: c.name, private: c.private, role: channelRole(data.identity, { manager, createdByKey: c.created_by_user === context.userId ? c.created_by_key : '', role: chRoles.get(c.id) }) })).filter(c => canSeeChannel(c.private, c.role));
  // An unknown or deleted channel falls back to General rather than failing.
  const channel = visible.some(c => c.id === data.channel) ? data.channel ?? '' : '';
  const mq = db.from('club_messages').select('id,sender_key,content,created_at,attachment_path,attachment_kind,attachment_name').eq('club_id', data.clubId);
  const [msgs, counts] = await Promise.all([
    status === 'approved' ? (channel ? mq.eq('channel_id', channel) : mq.is('channel_id', null)).order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [], error: null }),
    status === 'approved' ? channelUnread(db, data.clubId, data.identity, ['', ...visible.map(c => c.id)], marks.data ?? [], mine.data?.joined_at ?? new Date().toISOString()) : Promise.resolve(new Map<string, number>()),
  ]);
  const channels: Channel[] = [{ id: '', name: 'General', private: false, role: '' as ChannelRole }, ...visible].map(c => ({ ...c, unread: c.id === channel ? 0 : counts.get(c.id) ?? 0 }));
  if (rows.error || msgs.error) throw new Error('Group chat could not be loaded.');
  const people = await resolvePeople(db, [...(rows.data ?? []).map(r => r.member_key), ...(msgs.data ?? []).map(m => m.sender_key)]);
  // Membership is verified above; the database only allows attachment paths inside this club's folder.
  const paths = (msgs.data ?? []).flatMap(m => m.attachment_path ? [m.attachment_path] : []);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const signed = await supabaseAdmin.storage.from('member-media').createSignedUrls(paths, 600);
    for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  const list = (rows.data ?? []).filter(r => manager || r.status === 'approved').map(r => { const p = people.get(r.member_key); return { key: r.member_key, name: p?.name || 'Member', avatar: p?.avatar ?? '', status: r.status as Person['status'], role: memberBadge(r.member_key, ownerKey, r.role), title: r.title ? `${r.title_style}|${r.title}` : '' }; });
  const titles = new Map((rows.data ?? []).map(r => [r.member_key, r.title ? `${r.title_style}|${r.title}` : '']));
  return { ...base, channels, channel, members: list.filter(p => p.status === 'approved').length, people: list, messages: (msgs.data ?? []).reverse().map(m => { const p = people.get(m.sender_key); return { id: m.id, key: m.sender_key, name: p?.name || 'Member', avatar: p?.avatar ?? '', title: titles.get(m.sender_key) ?? '', mine: m.sender_key === data.identity || (m.sender_key === data.clubId && ownerKey === data.identity), content: m.content, createdAt: m.created_at, attachmentUrl: m.attachment_path ? urls.get(m.attachment_path) ?? null : null, attachmentKind: m.attachment_kind, attachmentName: m.attachment_name }; }) };
});

export const setClubMembership = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => joinSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  if (data.join && isMemberClubId(data.clubId)) { const c = await db.from('member_clubs').select('id').eq('id', data.clubId).maybeSingle(); if (!c.data) throw new Error('This club no longer exists.'); }
  const r = data.join
    ? await db.from('club_members').upsert({ club_id: data.clubId, user_id: context.userId, member_key: data.identity }, { onConflict: 'club_id,member_key', ignoreDuplicates: true })
    : await db.from('club_members').delete().eq('club_id', data.clubId).eq('member_key', data.identity).eq('user_id', context.userId);
  if (r.error) throw new Error('Membership could not be updated.');
  return { ok: true };
});

export const sendClubMessage = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubMessageSchema.parse(i)).handler(async ({ data, context }) => {
  await authorize(context.supabase, data.identity);
  const file = data.attachment;
  if (file && !validClubAttachmentPath(file.path, context.userId, data.clubId)) throw new Error('This attachment is not allowed.');
  const r = await context.supabase.from('club_messages').insert({ club_id: data.clubId, user_id: context.userId, sender_key: data.identity, channel_id: data.channel ?? null, content: data.content || `📎 ${file?.name ?? ''}`, attachment_path: file?.path ?? null, attachment_kind: file?.kind ?? null, attachment_name: file?.name ?? null });
  if (r.error) throw new Error(data.channel ? 'This channel is archived or private, so you cannot post in it.' : 'Join the club to post in its group chat.');
  return { ok: true };
});

export const saveClubSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubSettingsSchema.parse(i)).handler(async ({ data, context }) => {
  if (!(await managerAs(context.supabase, data.clubId, data.identity))) throw new Error('Only club managers can change these settings.');
  const r = await context.supabase.from('club_settings').upsert({ club_id: data.clubId, join_mode: data.joinMode, members_public: data.membersPublic, public_browse: data.publicBrowse, members_can_upload: data.membersCanUpload, members_can_host: data.membersCanHost, channels_disabled: data.channelsDisabled, members_can_create_channels: data.membersCanCreateChannels, updated_at: new Date().toISOString() });
  if (r.error) throw new Error('Only club managers can change these settings.');
  return { ok: true };
});

export const reviewClubMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => reviewMemberSchema.parse(i)).handler(async ({ data, context }) => {
  if (!(await managerAs(context.supabase, data.clubId, data.identity))) throw new Error('Only club managers can review members.');
  if (!data.approve && data.memberKey === (await clubOwnerKey(context.supabase, data.clubId))) throw new Error('The club owner cannot be removed.');
  const q = context.supabase.from('club_members');
  const r = data.approve
    ? await q.update({ status: 'approved' }).eq('club_id', data.clubId).eq('member_key', data.memberKey).select('member_key')
    : await q.delete().eq('club_id', data.clubId).eq('member_key', data.memberKey).select('member_key');
  if (r.error || !r.data?.length) throw new Error('Only club managers can review members.');
  return { ok: true };
});

export const loadClubForum = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubIdSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const [member, manager, moderator] = await Promise.all([db.rpc('is_club_member_as', { _club: data.clubId, _key: data.identity }), managerAs(db, data.clubId, data.identity), moderatorAs(db, data.clubId, data.identity)]);
  const visitor = member.data !== true && !manager;
  if (visitor) {
    const open = await db.rpc('club_is_browsable', { _club: data.clubId });
    if (open.data !== true) throw new Error('This community is private. Join the club to read its forum.');
  }
  // Visitors to an open club cannot read member-only storage, so their photo links are signed server-side after the open check.
  const storage = visitor ? (await import('@/integrations/supabase/client.server')).supabaseAdmin.storage : db.storage;
  const role = manager ? 'manager' as const : moderator ? 'moderator' as const : 'member' as const;
  const posts = await db.from('club_posts').select('id,user_id,author_key,title,body,announcement,created_at,photos,library_only,event_id').eq('club_id', data.clubId).order('announcement', { ascending: false }).order('created_at', { ascending: false }).limit(100);
  if (posts.error) throw new Error('Forum could not be loaded.');
  const ids = (posts.data ?? []).map(p => p.id);
  const titleRows = await db.from('club_members').select('member_key,title,title_style,role,status').eq('club_id', data.clubId);
  const titles = new Map((titleRows.data ?? []).map(r => [r.member_key, `${r.title_style}|${r.title}`]));
  const [likes, replies] = ids.length ? await Promise.all([
    db.from('club_post_likes').select('post_id,liker_key').in('post_id', ids),
    db.from('club_post_replies').select('id,post_id,author_key,body,created_at').in('post_id', ids).order('created_at', { ascending: true }),
  ]) : [{ data: [] as { post_id: string; liker_key: string }[] }, { data: [] as { id: string; post_id: string; author_key: string; body: string; created_at: string }[] }];
  const [libraryEdits, librarySettings, ownerKey] = await Promise.all([db.from('club_library_photos').select('*').eq('club_id', data.clubId), db.from('club_settings').select('members_can_upload').eq('club_id', data.clubId).maybeSingle(), clubOwnerKey(db, data.clubId)]);
  if (libraryEdits.error || librarySettings.error) throw new Error('Library settings could not be loaded.');
  const privileged = new Set((titleRows.data ?? []).filter(m => m.status === 'approved' && ['admin','moderator'].includes(m.role)).map(m => m.member_key));
  privileged.add(ownerKey); privileged.add(data.clubId);
  const people = await resolvePeople(db, [...(posts.data ?? []).map(p => p.author_key), ...(replies.data ?? []).map(r => r.author_key)]);
  return await Promise.all((posts.data ?? []).map(async p => {
    const postLikes = (likes.data ?? []).filter(l => l.post_id === p.id);
    const postReplies = (replies.data ?? []).filter(r => r.post_id === p.id).map(r => { const who = people.get(r.author_key); return { id: r.id, key: r.author_key, name: who?.name || 'Member', avatar: who?.avatar ?? '', title: titles.get(r.author_key) ?? '', body: r.body, createdAt: r.created_at, canDelete: forumRights(role, r.author_key === data.identity).canDelete }; });
    const paths = p.photos.filter(path => validForumPhoto(path, p.user_id, data.clubId));
    const signed = paths.length ? await storage.from('member-media').createSignedUrls(paths, 300) : null;
    if (signed?.error) throw new Error('Forum photos could not be loaded.');
    const author = people.get(p.author_key);
    return { id: p.id, key: p.author_key, name: author?.name || 'Member', avatar: author?.avatar ?? '', memberTitle: titles.get(p.author_key) ?? '', title: p.title, body: p.body, announcement: p.announcement, libraryOnly: p.library_only, eventId: p.event_id ?? undefined, createdAt: p.created_at, canDelete: forumRights(role, p.author_key === data.identity).canDelete, likeCount: postLikes.length, liked: postLikes.some(l => l.liker_key === data.identity), replies: postReplies, photos: (signed?.data ?? []).flatMap(photo => photo.signedUrl ? [photo.signedUrl] : []), libraryPhotos: (signed?.data ?? []).flatMap(photo => { if (!photo.signedUrl || !photo.path) return []; const edit = libraryEdits.data?.find(e => e.post_id === p.id && e.path === photo.path); return [{ src: photo.signedUrl, path: photo.path, postId: p.id, eventId: edit ? edit.event_id ?? undefined : p.event_id ?? undefined, libraryVisible: includeLibraryPhoto(p.library_only, privileged.has(p.author_key), librarySettings.data?.members_can_upload ?? true, edit?.hidden ?? false), canManage: manager || p.author_key === data.identity }]; }) };
  }));
});

export const createForumPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumPostSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  if (data.photos.some(path => !validForumPhoto(path, context.userId, data.clubId))) throw new Error('Invalid forum photo.');
  const [membership, manager, moderator] = await Promise.all([db.rpc('is_club_member_as', { _club: data.clubId, _key: data.identity }), managerAs(db, data.clubId, data.identity), moderatorAs(db, data.clubId, data.identity)]);
  if (membership.data !== true && !manager) throw new Error('Join the club to post in its forum.');
  if (data.libraryOnly && !canUploadLibraryPhoto(true, manager || moderator, (await db.from('club_settings').select('members_can_upload').eq('club_id', data.clubId).maybeSingle()).data?.members_can_upload ?? true)) throw new Error('Only club managers can add photos in this community.');
  if (data.libraryOnly && !data.photos.length) throw new Error('Choose at least one photo.');
  if (data.eventId) {
    const own = data.eventId.startsWith('hosted-')
      ? !!(await db.from('hosted_events').select('id').eq('id', data.eventId.slice('hosted-'.length)).or(`club_id.eq.${data.clubId},host_key.eq.${data.clubId}`).maybeSingle()).data
      : arenaEvents.some(e => e.id === data.eventId && e.merchantId === data.clubId);
    if (!own) throw new Error('Choose an event from this club.');
  }
  for (const path of data.photos) {
    const object = await db.storage.from('member-media').download(path);
    if (object.error || !object.data?.size || !['image/jpeg', 'image/png', 'image/webp'].includes(object.data.type)) throw new Error('Upload a valid forum photo before posting.');
  }
  const r = await db.from('club_posts').insert({ club_id: data.clubId, user_id: context.userId, author_key: data.identity, title: data.title, body: data.body, announcement: !data.libraryOnly && data.announcement && (manager || moderator), photos: data.photos, library_only: data.libraryOnly, event_id: data.eventId ?? null });
  if (r.error) throw new Error('Join the club to post in its forum.');
  return { ok: true };
});

export const deleteForumPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const post = await db.from('club_posts').select('author_key').eq('id', data.postId).eq('club_id', data.clubId).maybeSingle();
  if (post.error || !post.data) throw new Error('Post could not be found.');
  if (post.data.author_key !== data.identity && !(await moderatorAs(db, data.clubId, data.identity))) throw new Error('Only the author, a moderator or a club manager can remove this post.');
  const r = await db.from('club_posts').delete().eq('id', data.postId).eq('club_id', data.clubId);
  if (r.error) throw new Error('Post could not be removed.');
  return { ok: true };
});

export const toggleForumLike = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const existing = await db.from('club_post_likes').select('post_id').eq('post_id', data.postId).eq('liker_key', data.identity).maybeSingle();
  const r = existing.data
    ? await db.from('club_post_likes').delete().eq('post_id', data.postId).eq('liker_key', data.identity)
    : await db.from('club_post_likes').insert({ post_id: data.postId, club_id: data.clubId, liker_key: data.identity, user_id: context.userId });
  if (r.error) throw new Error('Join the club to like forum topics.');
  return { liked: !existing.data };
});

export const addForumReply = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumReplySchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const r = await db.from('club_post_replies').insert({ post_id: data.postId, club_id: data.clubId, author_key: data.identity, user_id: context.userId, body: data.body });
  if (r.error) throw new Error('Join the club to reply.');
  return { ok: true };
});

export const deleteForumReply = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => forumReplyDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const reply = await db.from('club_post_replies').select('author_key').eq('id', data.replyId).eq('club_id', data.clubId).maybeSingle();
  if (reply.error || !reply.data) throw new Error('Reply could not be found.');
  if (reply.data.author_key !== data.identity && !(await moderatorAs(db, data.clubId, data.identity))) throw new Error('Only the author, a moderator or a club manager can remove this reply.');
  const r = await db.from('club_post_replies').delete().eq('id', data.replyId).eq('club_id', data.clubId);
  if (r.error) throw new Error('Reply could not be removed.');
  return { ok: true };
});

export const setClubMemberRole = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => memberRoleSchema.parse(i)).handler(async ({ data, context }) => {
  await authorize(context.supabase, data.identity);
  if (!(await managerAs(context.supabase, data.clubId, data.identity))) throw new Error('Only club managers can change roles.');
  if (data.memberKey === (await clubOwnerKey(context.supabase, data.clubId)) || data.memberKey === data.identity) throw new Error('The club owner and your own role cannot be changed.');
  const r = await context.supabase.from('club_members').update({ role: data.role }).eq('club_id', data.clubId).eq('member_key', data.memberKey).eq('status', 'approved').select('member_key');
  if (r.error || !r.data?.length) throw new Error('Role could not be changed.');
  return { ok: true };
});

export const setClubMemberTitle = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => memberTitleSchema.parse(i)).handler(async ({ data, context }) => {
  await authorize(context.supabase, data.identity);
  if (!(await managerAs(context.supabase, data.clubId, data.identity))) throw new Error('Only club admins can set titles.');
  const r = await context.supabase.from('club_members').update({ title: data.title, title_style: data.style }).eq('club_id', data.clubId).eq('member_key', data.memberKey).eq('status', 'approved').select('member_key');
  if (r.error || !r.data?.length) throw new Error('Title could not be saved.');
  return { ok: true };
});

export const loadMyClubs = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => identityOnlySchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const [r, marks] = await Promise.all([
    db.from('club_members').select('club_id,status,joined_at,muted').eq('member_key', data.identity).eq('user_id', context.userId).order('joined_at', { ascending: false }),
    db.from('club_chat_reads').select('club_id,channel,last_read_at').eq('member_key', data.identity).eq('user_id', context.userId),
  ]);
  if (r.error) throw new Error('Your communities could not be loaded.');
  const ids = (r.data ?? []).map(m => m.club_id).filter(isMemberClubId);
  const joined = (r.data ?? []).filter(m => m.status === 'approved').map(m => m.club_id);
  const chans = joined.length ? await db.from('club_channels').select('id,club_id,name,private,created_by_key,created_by_user').in('club_id', joined).order('position').order('created_at') : { data: [] };
  // Private channels count towards unread only for an identity that can open them.
  const privClubs = [...new Set((chans.data ?? []).filter(c => c.private).map(c => c.club_id))];
  const [chMine, mgrs] = await Promise.all([
    privClubs.length ? db.from('club_channel_members').select('channel_id').eq('member_key', data.identity).eq('user_id', context.userId) : Promise.resolve({ data: [] as { channel_id: string }[] }),
    Promise.all(privClubs.map(async id => [id, await managerAs(db, id, data.identity)] as const)),
  ]);
  const inCh = new Set((chMine.data ?? []).map(c => c.channel_id)); const mgrOf = new Map(mgrs);
  const seen = (chans.data ?? []).filter(c => !c.private || inCh.has(c.id) || mgrOf.get(c.club_id) === true || (c.created_by_user === context.userId && c.created_by_key === data.identity));
  const created = ids.length ? await db.from('member_clubs').select('id,name,kind,sport,region,owner_id').in('id', ids) : { data: [], error: null };
  if (created.error) throw new Error('Your communities could not be loaded.');
  // WhatsApp-style preview: latest group-chat message and unread count since this identity last opened the chat.
  const activity = new Map(await Promise.all((r.data ?? []).filter(m => m.status === 'approved').map(async m => {
    const list = [{ id: '', name: 'General' }, ...seen.filter(c => c.club_id === m.club_id)];
    const [last, counts] = await Promise.all([
      db.from('club_messages').select('sender_key,content,created_at,attachment_kind,attachment_name,channel_id').eq('club_id', m.club_id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      channelUnread(db, m.club_id, data.identity, list.map(c => c.id), (marks.data ?? []).filter(k => k.club_id === m.club_id), m.joined_at),
    ]);
    const channels = list.map(c => ({ id: c.id, name: c.name, unread: counts.get(c.id) ?? 0 }));
    return [m.club_id, { last: last.data, channels, unread: channels.reduce((n, c) => n + c.unread, 0) }] as const;
  })));
  const people = await resolvePeople(db, [...activity.values()].flatMap(a => a.last ? [a.last.sender_key] : []));
  return (r.data ?? []).flatMap(m => {
    const catalogue = findMerchant(m.club_id);
    const club = catalogue ?? created.data?.find(c => c.id === m.club_id);
    if (!club) return [];
    const managed = catalogue ? data.identity === 'justin-sports' : 'owner_id' in club && club.owner_id === context.userId && data.identity === context.userId;
    const a = activity.get(m.club_id);
    const last = a?.last ? { content: a.last.content, kind: a.last.attachment_kind, name: a.last.attachment_name, createdAt: a.last.created_at, channel: { id: a.last.channel_id ?? '', name: a.channels.find(c => c.id === (a.last?.channel_id ?? ''))?.name ?? 'General' }, sender: a.last.sender_key === data.identity ? 'You' : (people.get(a.last.sender_key)?.name.split(' ')[0] || 'Member') } : null;
    return [{ clubId: m.club_id, status: m.status as 'approved' | 'pending', managed, muted: m.muted, unread: m.muted ? 0 : a?.unread ?? 0, channels: m.muted ? [] : (a?.channels ?? []).filter(c => c.unread > 0), channelCount: a?.channels.length ?? 1, last, activeAt: last?.createdAt ?? m.joined_at, club: { name: club.name, kind: club.kind, sport: club.sport, region: club.region, image: 'image' in club ? club.image : undefined } }];
  }).sort((a, b) => (a.status === 'pending' ? 1 : 0) - (b.status === 'pending' ? 1 : 0) || b.activeAt.localeCompare(a.activeAt));
});

export const markClubChatRead = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubChatSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc('mark_club_chat_read', { _club: data.clubId, identity_key: data.identity, _channel: data.channel ?? '' });
  if (r.error) throw new Error('Read status could not be saved.');
  return { ok: true };
});

/** Managers, and members when the club allows it, add channels; only the channel's admins rename it or change who can see it. General is built in. */
export const saveClubChannel = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubChannelSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  if (data.name.toLowerCase() === 'general') throw new Error('A channel with this name already exists.');
  let r;
  if (data.channelId) {
    if ((await channelAccess(db, data.clubId, data.channelId, data.identity, context.userId)).role !== 'admin') throw new Error('Only the channel admins can change this channel.');
    r = await db.from('club_channels').update({ name: data.name, ...(data.private === undefined ? {} : { private: data.private }) }).eq('id', data.channelId).eq('club_id', data.clubId).select('id').maybeSingle();
  } else {
    const [manager, s, me] = await Promise.all([
      managerAs(db, data.clubId, data.identity),
      db.from('club_settings').select('channels_disabled,members_can_create_channels').eq('club_id', data.clubId).maybeSingle(),
      db.from('club_members').select('status').eq('club_id', data.clubId).eq('member_key', data.identity).eq('user_id', context.userId).maybeSingle(),
    ]);
    const disabled = s.data?.channels_disabled ?? false;
    if (!canCreateChannel(manager, (s.data?.members_can_create_channels ?? false) && me.data?.status === 'approved', disabled)) throw new Error(disabled ? 'Channels are archived. Turn them back on in Manage to add one.' : 'Only club managers can add channels.');
    r = await db.from('club_channels').insert({ club_id: data.clubId, name: data.name, private: data.private ?? false, created_by_key: data.identity, created_by_user: context.userId }).select('id').maybeSingle();
  }
  if (r.error?.code === '23505') throw new Error('A channel with this name already exists.');
  if (r.error?.message.includes('Channel limit')) throw new Error('A club can have up to 12 extra channels.');
  if (r.error || !r.data) throw new Error('The channel could not be saved.');
  return { id: r.data.id };
});

export const deleteClubChannel = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubChannelDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  if ((await channelAccess(db, data.clubId, data.channelId, data.identity, context.userId)).role !== 'admin') throw new Error('Only the channel admins can delete this channel.');
  const r = await db.from('club_channels').delete().eq('id', data.channelId).eq('club_id', data.clubId).select('id');
  if (r.error || !r.data?.length) throw new Error('The channel could not be deleted.');
  return { ok: true };
});

/** Who is in a channel, and (for its admins and moderators) which club members can still be invited. */
export const loadChannelMembers = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubChannelDeleteSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const { channel, role } = await channelAccess(db, data.clubId, data.channelId, data.identity, context.userId);
  if (!canSeeChannel(channel.private, role)) throw new Error('This channel is private.');
  const staff = role === 'admin' || role === 'moderator';
  const [rows, club] = await Promise.all([
    db.from('club_channel_members').select('member_key,role').eq('channel_id', data.channelId).order('joined_at'),
    staff ? db.from('club_members').select('member_key').eq('club_id', data.clubId).eq('status', 'approved').order('joined_at').limit(500) : Promise.resolve({ data: [] as { member_key: string }[] }),
  ]);
  const owner = channel.created_by_key;
  const listed = new Set([owner, ...(rows.data ?? []).map(r => r.member_key)].filter(Boolean));
  const candidates = (club.data ?? []).map(m => m.member_key).filter(k => !listed.has(k));
  const people = await resolvePeople(db, [...listed, ...candidates]);
  const person = (key: string) => ({ key, name: people.get(key)?.name || 'Member', avatar: people.get(key)?.avatar ?? '' });
  return {
    name: channel.name, private: channel.private, role, ownerKey: owner,
    members: [...(owner ? [{ ...person(owner), role: 'owner' }] : []), ...(rows.data ?? []).filter(r => r.member_key !== owner).map(r => ({ ...person(r.member_key), role: r.role }))],
    candidates: candidates.map(person),
  };
});

/** Invite, remove, promote or demote a channel member, or hand the channel to another club member. Row-level rules repeat every check per account. */
export const updateChannelMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => channelMemberSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; await authorize(db, data.identity);
  const { channel, role } = await channelAccess(db, data.clubId, data.channelId, data.identity, context.userId);
  const rows = db.from('club_channel_members');
  const target = await rows.select('role').eq('channel_id', data.channelId).eq('member_key', data.memberKey).maybeSingle();
  const denied = new Error('You cannot manage this channel member.');
  const clubUser = async (key: string) => (await db.from('club_members').select('user_id').eq('club_id', data.clubId).eq('member_key', key).eq('status', 'approved').maybeSingle()).data?.user_id;
  if (data.action === 'add') {
    if (role !== 'admin' && role !== 'moderator') throw denied;
    if (target.data) return { ok: true };
    const uid = await clubUser(data.memberKey);
    if (!uid) throw new Error('Only approved club members can join a channel.');
    if ((await db.from('club_channel_members').insert({ channel_id: data.channelId, member_key: data.memberKey, user_id: uid })).error) throw denied;
  } else if (data.action === 'remove') {
    if (data.memberKey === channel.created_by_key) throw new Error('Hand the channel to someone else before its owner leaves.');
    if (!(data.memberKey === data.identity || role === 'admin' || (role === 'moderator' && target.data?.role === 'member'))) throw denied;
    if ((await db.from('club_channel_members').delete().eq('channel_id', data.channelId).eq('member_key', data.memberKey)).error) throw denied;
  } else if (data.action === 'transfer') {
    if (role !== 'admin') throw denied;
    const uid = await clubUser(data.memberKey);
    if (!uid) throw new Error('Only approved club members can own a channel.');
    // The previous owner stays in the channel as an ordinary member.
    if (channel.created_by_key && channel.created_by_user) await db.from('club_channel_members').upsert({ channel_id: data.channelId, member_key: channel.created_by_key, user_id: channel.created_by_user }, { onConflict: 'channel_id,member_key', ignoreDuplicates: true });
    const moved = await db.from('club_channels').update({ created_by_key: data.memberKey, created_by_user: uid }).eq('id', data.channelId).eq('club_id', data.clubId);
    if (moved.error) throw new Error('The channel could not be handed over.');
  } else {
    if (role !== 'admin' || !target.data) throw denied;
    if ((await db.from('club_channel_members').update({ role: data.action }).eq('channel_id', data.channelId).eq('member_key', data.memberKey)).error) throw denied;
  }
  return { ok: true };
});

export type ClubFeedReply = { id: string; name: string; body: string; createdAt: string };
export type ClubAnnouncement = { id: string; clubId: string; club: string; announcement: boolean; title: string; body: string; author: string; authorKey: string; authorAvatar?: string | undefined; createdAt: string; photos: string[]; likeCount: number; liked: boolean; replies: ClubFeedReply[] };

/** Forum topics (announcements and member posts) from clubs this identity has joined (approved only); same rows, likes and replies as the club forum. */
export const loadClubAnnouncements = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => identityOnlySchema.parse(i)).handler(async ({ data, context }): Promise<ClubAnnouncement[]> => {
  const db = context.supabase; await authorize(db, data.identity);
  const memberships = await db.from('club_members').select('club_id').eq('member_key', data.identity).eq('user_id', context.userId).eq('status', 'approved');
  if (memberships.error) throw new Error('Club posts could not be loaded.');
  const joined = [...new Set((memberships.data ?? []).map(m => m.club_id))];
  if (!joined.length) return [];
  const posts = await db.from('club_posts').select('id,club_id,user_id,author_key,title,body,announcement,created_at,photos').in('club_id', joined).order('created_at', { ascending: false }).limit(60);
  if (posts.error) throw new Error('Club posts could not be loaded.');
  const rows = posts.data ?? [];
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const clubIds = [...new Set(rows.map(r => r.club_id))];
  const names = new Map<string, string>();
  for (const id of clubIds) { const merchant = findMerchant(id); if (merchant) names.set(id, merchant.name); }
  const memberOnly = clubIds.filter(id => !names.has(id));
  const [memberClubs, likes, replies] = await Promise.all([
    memberOnly.length ? db.from('member_clubs').select('id,name').in('id', memberOnly) : Promise.resolve({ data: [] as { id: string; name: string }[], error: null }),
    db.from('club_post_likes').select('post_id,liker_key').in('post_id', ids),
    db.from('club_post_replies').select('id,post_id,author_key,body,created_at').in('post_id', ids).order('created_at', { ascending: true }),
  ]);
  if (memberClubs.error || likes.error || replies.error) throw new Error('Club posts could not be loaded.');
  for (const row of memberClubs.data ?? []) names.set(row.id, row.name);
  const people = await resolvePeople(db, [...rows.map(r => r.author_key), ...(replies.data ?? []).map(r => r.author_key)]);
  return await Promise.all(rows.map(async r => {
    const paths = r.photos.filter(path => validForumPhoto(path, r.user_id, r.club_id));
    const signed = paths.length ? await db.storage.from('member-media').createSignedUrls(paths, 300) : null;
    if (signed?.error) throw new Error('Club post photos could not be loaded.');
    const postLikes = (likes.data ?? []).filter(l => l.post_id === r.id);
    const postReplies = (replies.data ?? []).filter(x => x.post_id === r.id).map(x => ({ id: x.id, name: people.get(x.author_key)?.name || 'Member', body: x.body, createdAt: x.created_at }));
    return { id: r.id, clubId: r.club_id, club: names.get(r.club_id) ?? 'Club', announcement: r.announcement, title: r.title, body: r.body, author: people.get(r.author_key)?.name || 'Member', authorKey: r.author_key, authorAvatar: people.get(r.author_key)?.avatar || undefined, createdAt: r.created_at, photos: (signed?.data ?? []).flatMap(photo => photo.signedUrl ? [photo.signedUrl] : []), likeCount: postLikes.length, liked: postLikes.some(l => l.liker_key === data.identity), replies: postReplies };
  }));
});

/** Mute silences this community's unread dot and forum notifications for the acting identity only. */
export const setClubMute = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubMuteSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc('set_club_mute', { _club: data.clubId, identity_key: data.identity, _muted: data.muted });
  if (r.error) throw new Error('Could not change notifications for this community.');
  return { ok: true };
});

/** Only the creator of a member-created club can hand it over; the database re-checks owner and target. */
export const transferClubOwnership = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => clubTransferSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc('transfer_club_ownership', { _club: data.clubId, identity_key: data.identity, _new_key: data.memberKey });
  if (r.error) throw new Error('Ownership could not be transferred. Choose an approved member with a personal account.');
  return { ok: true };
});

const libraryPhotoSchema = clubIdSchema.extend({ postId: z.string().uuid(), path: z.string().min(1).max(500), eventId: z.string().regex(/^[a-z0-9-]{1,100}$/).nullable(), hidden: z.boolean() });
const libraryAlbumSchema = clubIdSchema.extend({ eventId: z.string().regex(/^[a-z0-9-]{1,100}$/), title: z.string().trim().max(120), coverPath: z.string().max(500), hidden: z.boolean() });
async function verifyLibraryEvent(db: Db, clubId: string, eventId: string) {
  const valid = eventId.startsWith('hosted-') ? !!(await db.from('hosted_events').select('id').eq('id',eventId.slice(7)).eq('club_id',clubId).maybeSingle()).data : arenaEvents.some(e => e.id === eventId && e.merchantId === clubId);
  if (!valid) throw new Error('Choose an event from this club.');
}
export const saveLibraryPhoto = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => libraryPhotoSchema.parse(i)).handler(async ({data,context}) => {
  const db=context.supabase; await authorize(db,data.identity);
  const post=await db.from('club_posts').select('author_key,photos').eq('id',data.postId).eq('club_id',data.clubId).maybeSingle();
  if (!post.data || !post.data.photos.includes(data.path) || (post.data.author_key!==data.identity && !await managerAs(db,data.clubId,data.identity))) throw new Error('Only the uploader or club manager can edit this photo.');
  if(data.eventId) await verifyLibraryEvent(db,data.clubId,data.eventId);
  const result=await db.from('club_library_photos').upsert({post_id:data.postId,path:data.path,club_id:data.clubId,editor_id:context.userId,editor_key:data.identity,event_id:data.eventId,hidden:data.hidden});
  if(result.error) throw new Error('Photo settings could not be saved.'); return {ok:true};
});
export const loadLibraryAlbums = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(i=>clubIdSchema.parse(i)).handler(async({data,context})=>{
  await authorize(context.supabase,data.identity); const r=await context.supabase.from('club_library_albums').select('event_id,title,cover_path,hidden').eq('club_id',data.clubId); if(r.error) throw new Error('Albums could not be loaded.'); return r.data;
});
export const saveLibraryAlbum = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(i=>libraryAlbumSchema.parse(i)).handler(async({data,context})=>{
  const db=context.supabase; await authorize(db,data.identity); if(!await managerAs(db,data.clubId,data.identity)) throw new Error('Only club managers can edit albums.'); await verifyLibraryEvent(db,data.clubId,data.eventId);
  if(data.coverPath) { const p=await db.from('club_posts').select('id').eq('club_id',data.clubId).contains('photos',[data.coverPath]).limit(1); if(!p.data?.length) throw new Error('Choose a photo from this club.'); }
  const r=await db.from('club_library_albums').upsert({club_id:data.clubId,event_id:data.eventId,title:data.title,cover_path:data.coverPath,hidden:data.hidden,editor_id:context.userId,editor_key:data.identity}); if(r.error) throw new Error('Album settings could not be saved.'); return {ok:true};
});
