import { usePageOverrides } from '@/components/managed-page-editor';
import { withPageOverride } from '@/lib/managed-pages';
import { usePublishAuthor } from '@/lib/publish-as';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import { seedPosts } from '@/lib/seed-posts';
export { seedPosts } from '@/lib/seed-posts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { listCloudPosts, createPost, seedLikeCounts } from '@/lib/posts.functions';
import { supabase } from '@/integrations/supabase/client';
import { getPublicProfile } from '@/lib/public-profile.functions';
import { seedPostStates } from './post-management.functions';
import { programmePhotos } from '@/lib/programme-photos';
import linYuHome from '@/assets/lin-yu-home-7.jpg';
import jiaXinAvatar from '@/assets/jia-xin-avatar.jpg';
import brandLogo from '@/assets/justin-logo.jpg.asset.json';
import type { ClubId } from '@/lib/clubs';
import { findMerchant } from '@/lib/catalog';
import type { CommunityCategory, PostTag } from '@/lib/community';
import type { Region } from '@/lib/catalog';

export type Member = { id: string; name: string; handle: string; badge: string; bio: string; clubs: ClubId[]; avatar: string; sessions: number; followers: number; following: number };
export type Post = { id: string; memberId: string; sport: string; image?: string; photos?: string[]; text: string; time: string; likes: number; category?: CommunityCategory; region?: Region; video?: string; videoPoster?: string; audio?: string; audioName?: string; tags?: PostTag[]; createdAt?: number; local?: boolean; cloud?: boolean; commentCount?: number; archived?: boolean; club?: string };

const p = programmePhotos as Record<ClubId, [string, string, string, string]>;
export const members: Member[] = [
  { id:'justin-sports',name:'JustIn Sports',handle:'@justinsports',badge:'club',bio:'',clubs:[],avatar:brandLogo.url,sessions:0,followers:0,following:0 },
  { id: 'lin-yu', name: 'Lin Yu 林雨', handle: '@linyu', badge: 'Brand Ambassador', bio: 'Keep pushing forward. Find your freedom in movement.', clubs: ['badminton', 'running', 'fitness', 'taekwondo', 'cycling'], avatar: linYuHome, sessions: 286, followers: 12800, following: 32 },
  { id: 'jia-xin', name: 'Jia Xin', handle: '@jiaxin', badge: 'AI Ambassador', bio: 'Move Together. Grow Stronger.', clubs: ['fitness', 'running', 'badminton'], avatar: jiaXinAvatar, sessions: 0, followers: 0, following: 0 },
  { id: 'mei-chen', name: 'Mei Chen', handle: '@meiruns', badge: 'Club Captain', bio: 'Sunrise 10K every Saturday. Coffee after, always.', clubs: ['running'], avatar: p.running[1], sessions: 142, followers: 486, following: 210 },
  { id: 'sophie-tan', name: 'Sophie Tan', handle: '@sophielifts', badge: 'Member', bio: 'Strength first. Deadlift PB hunting.', clubs: ['fitness'], avatar: p.fitness[1], sessions: 98, followers: 231, following: 154 },
  { id: 'jason-lim', name: 'Jason Lim', handle: '@jasonsmash', badge: 'Coach', bio: 'Badminton coach. Footwork is everything.', clubs: ['badminton'], avatar: p.badminton[0], sessions: 210, followers: 1020, following: 88 },
  { id: 'emma-wong', name: 'Emma Wong', handle: '@emmakicks', badge: 'Black Belt', bio: 'Poomsae, discipline and a lot of stretching.', clubs: ['taekwondo', 'fitness'], avatar: p.taekwondo[1], sessions: 175, followers: 654, following: 120 },
];


/** Clubs and academies as post authors, so page logo edits apply wherever they appear. */
export function merchantMember(id: string): Member | undefined {
  const m = findMerchant(id);
  return m ? { id, name: m.name, handle: `@${id}`, badge: m.kind === 'academy' ? 'Academy' : m.kind === 'venue' ? 'Venue' : 'Club', bio: m.bio, clubs: [], avatar: m.image ?? '', sessions: 0, followers: m.followers, following: 0 } : undefined;
}

const ME_KEY = 'justin-member';
export type Me = { name: string; sport: ClubId };
export const MAX_POST_PHOTOS = 20;
export function saveMe(me: Me) { localStorage.setItem(ME_KEY, JSON.stringify(me)); }

export function useCommunity() {
  const publicProfile=useServerFn(getPublicProfile);
  const managed=useQuery({queryKey:['public-managed-profiles'],queryFn:()=>Promise.all(['justin-sports','lin-yu','jia-xin'].map(id=>publicProfile({data:{id}}))),staleTime:60000});
  const { user, account, identity } = useAccount();
  const overrides = usePageOverrides();
  const clubs = useQuery({ queryKey: ['member-clubs'], queryFn: () => listMemberClubs() });
  const author = usePublishAuthor();
  const postIdentity = author && author !== user?.id ? author : undefined;
  const client = useQueryClient();
  const loadPosts = useServerFn(listCloudPosts);
  const publish = useServerFn(createPost);
  const cloud = useQuery({ queryKey: ['cloud-posts'], queryFn: () => loadPosts(), refetchInterval: 60000 });
  const loadSeedStates = useServerFn(seedPostStates);
  const states = useQuery({ queryKey: ['seed-post-states'], queryFn: () => loadSeedStates(), refetchInterval: 60000 });
  const loadSeedLikes = useServerFn(seedLikeCounts);
  const seedLikes = useQuery({ queryKey: ['seed-like-counts'], queryFn: () => loadSeedLikes(), refetchInterval: 60000 });
  const me: Me | null = account ? { name: account.profile.name, sport: (account.preferences.sports[0] ?? 'running') as ClubId } : null;
  const meMember: Member | null = account && user ? { id: user.id, name: account.profile.name, handle: '@member', badge: account.profile.label, bio: account.profile.bio, clubs: account.preferences.sports as ClubId[], avatar: account.avatar, sessions: 0, followers: 0, following: 0 } : null;
  const addPost = async (post: Omit<Post, 'id' | 'memberId' | 'time' | 'likes'>) => {
    if (!user) throw new Error('Sign in to publish.');
    const uploaded: string[] = [];
    let published = false;
    async function upload(source: string, kind: 'photo' | 'video' | 'audio') {
      const blob = await (await fetch(source)).blob();
      const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };
      const extension = extensions[blob.type];
      if (!extension || !blob.type.startsWith(kind === 'photo' ? 'image/' : `${kind}/`)) throw new Error('Unsupported media format.');
      const path = `${user?.id}/posts/${crypto.randomUUID()}.${extension}`;
      const result = await supabase.storage.from('member-media').upload(path, blob, { contentType: blob.type, upsert: false });
      if (result.error) throw new Error('Media upload failed. Please try a smaller file.');
      uploaded.push(path); return path;
    }
    try {
      const photos: string[] = [];
      for (const source of post.photos ?? []) photos.push(await upload(source, 'photo'));
      const video = post.video ? await upload(post.video, 'video') : '';
      const videoPoster = post.videoPoster ? await upload(post.videoPoster, 'photo') : '';
      const audio = post.audio ? await upload(post.audio, 'audio') : '';
      const result = await publish({ data: { text: post.text, sport: post.sport, category: post.category === 'All' ? 'Lifestyle' : post.category ?? 'Lifestyle', region: post.region ?? '', photos, video, videoPoster, audio, audioName: post.audioName ?? '', tags: post.tags ?? [], ...(postIdentity ? { identity: postIdentity } : {}) } });
      published = true;
      await client.invalidateQueries({ queryKey: ['cloud-posts'] });
      return result;
    } finally { if (!published && uploaded.length) await supabase.storage.from('member-media').remove(uploaded); }
  };
  const cloudPosts: Post[] = (cloud.data ?? []).map(post => ({ ...post, sport: post.sport as ClubId, category: post.category as CommunityCategory, region: post.region as Region, time: 'now' }));
  const cloudMembers: Member[] = (cloud.data ?? []).map(post => ({ id: post.memberId, name: post.author.name, badge: post.author.badge, avatar: post.author.avatar, handle: '@member', bio: '', clubs: [], sessions: 0, followers: 0, following: 0 }));
  const displayMembers = members.map(member=>{const cloud=managed.data?.find(p=>p?.id===member.id);return cloud?{...member,name:cloud.name,badge:cloud.badge,bio:cloud.bio,avatar:cloud.avatar||member.avatar}:member;});
  const brand=managed.data?.find(p=>p?.id==='justin-sports');
  if(brand && !displayMembers.some(m=>m.id===brand.id))displayMembers.push(brand);
  const clubMembers: Member[] = (clubs.data ?? []).map(c => ({ id: c.id, name: c.name, handle: '@' + c.id, badge: c.kind, bio: c.bio, clubs: [], avatar: c.logo ?? '', sessions: 0, followers: 0, following: 0 }));
  const allMembers = [...(meMember ? [meMember] : []), ...displayMembers, ...clubMembers, ...cloudMembers];
  const visibleSeeds = states.isSuccess ? seedPosts.flatMap(p => { const state = states.data.find(s => s.post_key === p.id); return state?.hidden ? [] : [{ ...p, text: state?.content ?? p.text, likes: seedLikes.data?.[p.id] ?? 0 }]; }) : [];
  return { me, meMember, posts: [...cloudPosts, ...visibleSeeds], error: cloud.error?.message || states.error?.message, allMembers, addPost, findMember: (id: string) => withPageOverride(allMembers.find(m => m.id === id) ?? merchantMember(id), overrides.get(id)) };
}
