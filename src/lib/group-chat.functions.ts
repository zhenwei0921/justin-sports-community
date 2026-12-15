import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { resolvePeople } from '@/lib/identity-display';
import { inboxIdentitySchema } from '@/lib/inbox';
import { inboxKeys, pageLabel } from '@/lib/managed-pages';
import { eventChatOpen } from '@/lib/event-registration';
import { loadEvent } from '@/lib/event-registration.server';
import { addGroupMembersSchema, groupMemberSchema, updateGroupSchema, createGroupSchema, groupSchema, messagePreview, sendGroupSchema, validGroupAttachmentPath } from '@/lib/group-chat';

type Db = SupabaseClient<Database>;
/** Signs group photos after membership has been verified by the caller's RLS-scoped read. */
async function signGroupAvatars(paths: string[]) {
  const urls = new Map<string, string>();
  const list = [...new Set(paths.filter(Boolean))];
  if (!list.length) return urls;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const signed = await supabaseAdmin.storage.from('member-media').createSignedUrls(list, 3600);
  for (const x of signed.data ?? []) if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl);
  return urls;
}
async function authorize(db: Db, identity: string) {
  const r = await db.rpc('can_use_chat_identity', { identity_key: identity });
  if (r.error || !r.data) throw new Error('This identity is unavailable.');
}
/** The member key this identity speaks as in the group (JustIn Sports also speaks for its managed pages). */
async function memberAs(db: Db, groupId: string, identity: string, userId: string, prefer?: string) {
  await authorize(db, identity);
  const r = await db.from('group_chat_members').select('member_key').eq('chat_id', groupId).eq('user_id', userId).in('member_key', inboxKeys(identity));
  const keys = (r.data ?? []).map(m => m.member_key);
  const own = prefer && keys.includes(prefer) ? prefer : keys.includes(identity) ? identity : keys[0];
  if (r.error || !own) throw new Error('This group is private.');
  return own;
}

/** An event's own group: its members follow the sign-up list, and it turns read-only once the event is over. */
async function eventGroup(db: Db, groupId: string): Promise<{ eventId: string | null; readOnly: boolean }> {
  const g = await db.from('group_chats').select('event_id').eq('id', groupId).maybeSingle();
  const eventId = g.data?.event_id ?? null;
  if (!eventId) return { eventId: null, readOnly: false };
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const e = await loadEvent(supabaseAdmin, eventId);
  return { eventId, readOnly: !e || !eventChatOpen(e.date, Date.now(), e.endsAt) };
}
async function notEventGroup(db: Db, groupId: string) {
  if ((await eventGroup(db, groupId)).eventId) throw new Error('This group follows the event sign-up list, so its members cannot be changed here.');
}

export type GroupCandidate = { key: string; name: string; avatar: string; sources: ('following' | 'follower' | 'club')[] };

/** People the identity can add: who it follows, its followers, and members of its joined clubs. */
export const loadGroupCandidates = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => inboxIdentitySchema.parse(i)).handler(async ({ data, context }): Promise<GroupCandidate[]> => {
  const db = context.supabase; await authorize(db, data.identity);
  const [following, followers, joined] = await Promise.all([
    db.from('follows').select('followed_key').eq('follower_key', data.identity).limit(300),
    db.from('follows').select('follower_key').eq('followed_key', data.identity).limit(300),
    db.from('club_members').select('club_id').eq('member_key', data.identity).eq('user_id', context.userId).eq('status', 'approved'),
  ]);
  const clubs = (joined.data ?? []).map(c => c.club_id);
  const mates = clubs.length ? await db.from('club_members').select('member_key').in('club_id', clubs).eq('status', 'approved').limit(500) : { data: [] as { member_key: string }[] };
  const sources = new Map<string, Set<GroupCandidate['sources'][number]>>();
  const add = (key: string, s: GroupCandidate['sources'][number]) => { if (!key || key === data.identity) return; if (!sources.has(key)) sources.set(key, new Set()); sources.get(key)!.add(s); };
  for (const r of following.data ?? []) add(r.followed_key, 'following');
  for (const r of followers.data ?? []) add(r.follower_key, 'follower');
  for (const r of mates.data ?? []) add(r.member_key, 'club');
  const people = await resolvePeople(db, [...sources.keys()]);
  return [...sources.entries()].flatMap(([key, s]) => { const p = people.get(key); return p?.name ? [{ key, name: p.name, avatar: p.avatar, sources: [...s] }] : []; }).sort((a, b) => a.name.localeCompare(b.name));
});

export const createGroupChat = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => createGroupSchema.parse(i)).handler(async ({ data, context }) => {
  await authorize(context.supabase, data.identity);
  const r = await context.supabase.rpc('create_group_chat', { creator: data.identity, title: data.title, members: [...new Set(data.members)] });
  if (r.error || !r.data) throw new Error(r.error?.message.includes('receive messages') ? 'None of the selected people can receive messages yet.' : 'The group could not be created.');
  return { id: r.data };
});

export type GroupSummary = { id: string; title: string; avatar: string; updatedAt: string; preview: string; sender: string; unread: number; members: number };

export const loadGroups = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => inboxIdentitySchema.parse(i)).handler(async ({ data, context }): Promise<GroupSummary[]> => {
  const db = context.supabase; await authorize(db, data.identity);
  const rowsMine = await db.from('group_chat_members').select('chat_id,member_key,last_read_at').in('member_key', inboxKeys(data.identity)).eq('user_id', context.userId);
  if (rowsMine.error) throw new Error('Your groups could not be loaded.');
  const byChat = new Map<string, { member_key: string; last_read_at: string }>();
  for (const m of rowsMine.data ?? []) if (!byChat.has(m.chat_id) || m.member_key === data.identity) byChat.set(m.chat_id, m);
  const ids = [...byChat.keys()];
  if (!ids.length) return [];
  const [groups, counts] = await Promise.all([
    db.from('group_chats').select('id,title,updated_at,avatar_path').in('id', ids),
    db.from('group_chat_members').select('chat_id').in('chat_id', ids),
  ]);
  if (groups.error) throw new Error('Your groups could not be loaded.');
  const rows = await Promise.all((groups.data ?? []).map(async g => {
    const me = byChat.get(g.id)!; const read = me.last_read_at;
    const [last, unread] = await Promise.all([
      db.from('group_chat_messages').select('sender_key,content,attachment_kind,attachment_name').eq('chat_id', g.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      db.from('group_chat_messages').select('id', { count: 'exact', head: true }).eq('chat_id', g.id).neq('sender_key', me.member_key).gt('created_at', read),
    ]);
    return { g, own: me.member_key, last: last.data, unread: unread.count ?? 0 };
  }));
  const people = await resolvePeople(db, rows.flatMap(r => r.last ? [r.last.sender_key] : []));
  const avatars = await signGroupAvatars(rows.map(r => r.g.avatar_path));
  return rows.map(({ g, own, last, unread }) => ({
    id: g.id, title: pageLabel(data.identity, own) + g.title, avatar: avatars.get(g.avatar_path) ?? '', updatedAt: g.updated_at, unread,
    members: (counts.data ?? []).filter(c => c.chat_id === g.id).length,
    preview: last ? messagePreview(last.content, last.attachment_kind, last.attachment_name) : '',
    sender: last ? (last.sender_key === own ? 'You' : people.get(last.sender_key)?.name.split(' ')[0] || 'Member') : '',
  })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
});

export const loadGroupMessages = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => groupSchema.parse(i)).handler(async ({ data, context }) => {
  const db = context.supabase; const own = await memberAs(db, data.groupId, data.identity, context.userId);
  const [group, members, msgs] = await Promise.all([
    db.from('group_chats').select('title,created_by_key,avatar_path').eq('id', data.groupId).single(),
    db.from('group_chat_members').select('member_key,role,user_id,last_read_at').eq('chat_id', data.groupId).order('joined_at'),
    db.from('group_chat_messages').select('id,sender_key,content,created_at,attachment_path,attachment_kind,attachment_name').eq('chat_id', data.groupId).order('created_at', { ascending: false }).limit(200),
  ]);
  if (group.error || members.error || msgs.error) throw new Error('This group could not be loaded.');
  const people = await resolvePeople(db, [...(members.data ?? []).map(m => m.member_key), ...(msgs.data ?? []).map(m => m.sender_key)]);
  // Membership is verified above; the database only accepts attachment paths inside this group's folder.
  const paths = (msgs.data ?? []).flatMap(m => m.attachment_path ? [m.attachment_path] : []);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const signed = await supabaseAdmin.storage.from('member-media').createSignedUrls(paths, 600);
    for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  // Keys this identity may speak as here (JustIn Sports can hold several managed pages in one group).
  const allowed = new Set(inboxKeys(data.identity));
  const myKeys = (members.data ?? []).filter(m => m.user_id === context.userId && allowed.has(m.member_key)).map(m => m.member_key);
  const person = (key: string) => ({ name: people.get(key)?.name || 'Member', avatar: people.get(key)?.avatar ?? '' });
  const avatar = (await signGroupAvatars([group.data.avatar_path])).get(group.data.avatar_path) ?? '';
  const lock = await eventGroup(db, data.groupId);
  return {
    eventId: lock.eventId, readOnly: lock.readOnly,
    title: pageLabel(data.identity, own) + group.data.title, name: group.data.title, avatar, avatarPath: group.data.avatar_path,
    role: (members.data ?? []).find(m => m.member_key === own)?.role ?? 'member',
    own, sendAs: myKeys.map(k => ({ key: k, name: person(k).name })),
    members: (members.data ?? []).map(m => ({ key: m.member_key, role: m.role, lastReadAt: m.last_read_at, you: myKeys.includes(m.member_key), ...person(m.member_key) })),
    messages: (msgs.data ?? []).reverse().map(m => ({ id: m.id, key: m.sender_key, ...person(m.sender_key), mine: myKeys.includes(m.sender_key), content: m.content, createdAt: m.created_at, attachmentUrl: m.attachment_path ? urls.get(m.attachment_path) ?? null : null, attachmentKind: m.attachment_kind, attachmentName: m.attachment_name })),
  };
});

export const sendGroupMessage = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => sendGroupSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId, data.as);
  if ((await eventGroup(context.supabase, data.groupId)).readOnly) throw new Error('This event has ended, so its group is read-only.');
  const file = data.attachment;
  if (file && !validGroupAttachmentPath(file.path, context.userId, data.groupId)) throw new Error('This attachment is not allowed.');
  const r = await context.supabase.from('group_chat_messages').insert({ chat_id: data.groupId, sender_key: own, sender_user: context.userId, content: data.text || `📎 ${file?.name ?? ''}`, attachment_path: file?.path ?? null, attachment_kind: file?.kind ?? null, attachment_name: file?.name ?? null });
  if (r.error) throw new Error('Your message could not be sent. Please try again.');
  return { ok: true };
});

export const markGroupRead = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => groupSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  const r = await context.supabase.rpc('mark_group_chat_read', { chat: data.groupId, identity_key: own });
  if (r.error) throw new Error('Read status could not be saved.');
  return { ok: true };
});

export const leaveGroup = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => groupSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  await notEventGroup(context.supabase, data.groupId);
  const r = await context.supabase.from('group_chat_members').delete().eq('chat_id', data.groupId).eq('member_key', own).eq('user_id', context.userId);
  if (r.error) throw new Error('You could not leave this group.');
  return { ok: true };
});

const friendly = (msg: string | undefined, fallback: string) => msg && /owner|member|photo|name|private|Leave/i.test(msg) ? msg : fallback;

export const updateGroup = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => updateGroupSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  const r = await context.supabase.rpc('update_group_chat', { chat: data.groupId, identity_key: own, new_title: data.title, new_avatar: data.avatar });
  if (r.error) throw new Error(friendly(r.error.message, 'Group settings could not be saved.'));
  return { ok: true };
});

export const addGroupMembers = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => addGroupMembersSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  await notEventGroup(context.supabase, data.groupId);
  const r = await context.supabase.rpc('add_group_members', { chat: data.groupId, identity_key: own, members: [...new Set(data.members)] });
  if (r.error) throw new Error(friendly(r.error.message, 'People could not be added.'));
  if (!r.data) throw new Error('None of the selected people could be added (they may already be in the group, have no messaging account, or the group is full).');
  return { added: r.data };
});

export const removeGroupMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => groupMemberSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  await notEventGroup(context.supabase, data.groupId);
  const r = await context.supabase.rpc('remove_group_member', { chat: data.groupId, identity_key: own, member: data.member });
  if (r.error) throw new Error(friendly(r.error.message, 'This member could not be removed.'));
  return { ok: true };
});

export const transferGroupOwnership = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(i => groupMemberSchema.parse(i)).handler(async ({ data, context }) => {
  const own = await memberAs(context.supabase, data.groupId, data.identity, context.userId);
  await notEventGroup(context.supabase, data.groupId);
  const r = await context.supabase.rpc('transfer_group_ownership', { chat: data.groupId, identity_key: own, new_owner: data.member });
  if (r.error) throw new Error(friendly(r.error.message, 'Ownership could not be transferred.'));
  return { ok: true };
});
