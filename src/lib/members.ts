import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { listCloudPosts, createPost } from '@/lib/posts.functions';
import { supabase } from '@/integrations/supabase/client';
import { getPublicProfile } from '@/lib/public-profile.functions';
import { programmePhotos } from '@/lib/programme-photos';
import linYuHome from '@/assets/lin-yu-home-7.jpg';
import linYuRun from '@/assets/lin-yu-run-1.jpg';
import linYuFit from '@/assets/lin-yu-fit-2.jpg';
import linYuBad from '@/assets/lin-yu-bad-idol.jpg';
import cycling1 from '@/assets/lin-yu-cycling-1.jpg';
import cycling2 from '@/assets/lin-yu-cycling-2.jpg';
import brandLogo from '@/assets/justin-logo.jpg.asset.json';
import type { ClubId } from '@/lib/clubs';
import type { CommunityCategory, PostTag } from '@/lib/community';
import type { Region } from '@/lib/catalog';

export type Member = { id: string; name: string; handle: string; badge: string; bio: string; clubs: ClubId[]; avatar: string; sessions: number; followers: number; following: number };
export type Post = { id: string; memberId: string; sport: ClubId; image?: string; photos?: string[]; text: string; time: string; likes: number; category?: CommunityCategory; region?: Region; video?: string; audio?: string; audioName?: string; tags?: PostTag[]; createdAt?: number; local?: boolean; cloud?: boolean; commentCount?: number };

const p = programmePhotos as Record<ClubId, [string, string, string, string]>;
export const members: Member[] = [
  { id:'justin-sports',name:'JustIn Sports',handle:'@justinsports',badge:'club',bio:'',clubs:[],avatar:brandLogo.url,sessions:0,followers:0,following:0 },
  { id: 'lin-yu', name: 'Lin Yu 林雨', handle: '@linyu', badge: 'Brand Ambassador', bio: 'Keep pushing forward. Find your freedom in movement.', clubs: ['badminton', 'running', 'fitness', 'taekwondo', 'cycling'], avatar: linYuHome, sessions: 286, followers: 12800, following: 32 },
  { id: 'mei-chen', name: 'Mei Chen', handle: '@meiruns', badge: 'Club Captain', bio: 'Sunrise 10K every Saturday. Coffee after, always.', clubs: ['running'], avatar: p.running[1], sessions: 142, followers: 486, following: 210 },
  { id: 'sophie-tan', name: 'Sophie Tan', handle: '@sophielifts', badge: 'Member', bio: 'Strength first. Deadlift PB hunting.', clubs: ['fitness'], avatar: p.fitness[1], sessions: 98, followers: 231, following: 154 },
  { id: 'jason-lim', name: 'Jason Lim', handle: '@jasonsmash', badge: 'Coach', bio: 'Badminton coach. Footwork is everything.', clubs: ['badminton'], avatar: p.badminton[0], sessions: 210, followers: 1020, following: 88 },
  { id: 'emma-wong', name: 'Emma Wong', handle: '@emmakicks', badge: 'Black Belt', bio: 'Poomsae, discipline and a lot of stretching.', clubs: ['taekwondo', 'fitness'], avatar: p.taekwondo[1], sessions: 175, followers: 654, following: 120 },
];

export const seedPosts: Post[] = [
  { id: 'lin-yu-cycling-intro', memberId: 'lin-yu', sport: 'cycling', image: cycling1, photos: [cycling1, cycling2], text: 'Two wheels, a little sunshine and a whole new way to move. Pink by the lake, blue on the cycleway — which ride is your favourite? See you with JustIn Cycling Club! 🚲 #JustInCycling #RideTogether', time: 'now', likes: 0 },
  { id: 's1', memberId: 'lin-yu', sport: 'badminton', image: linYuBad, text: 'Evening rally session with the club. Who is joining Friday?', time: '2h', likes: 324 },
  { id: 's2', memberId: 'mei-chen', sport: 'running', image: p.running[0], text: 'Sunrise 10K done. New pace record for the group!', time: '5h', likes: 88 },
  { id: 's3', memberId: 'sophie-tan', sport: 'fitness', image: p.fitness[2], text: 'Leg day complete. Shaking but happy.', time: '8h', likes: 61 },
  { id: 's4', memberId: 'emma-wong', sport: 'taekwondo', image: p.taekwondo[2], text: 'Poomsae practice with the juniors today. So proud of them.', time: '1d', likes: 112 },
  { id: 's5', memberId: 'jason-lim', sport: 'badminton', image: p.badminton[2], text: 'Footwork drill of the week: six-corner shadow, 3 sets.', time: '1d', likes: 74 },
  { id: 's6', memberId: 'lin-yu', sport: 'running', image: linYuRun, text: 'Riverside run before the sun sets. Find your pace.', time: '2d', likes: 451 },
  { id: 's7', memberId: 'lin-yu', sport: 'fitness', image: linYuFit, text: 'Strong is the new pretty.', time: '3d', likes: 502 },
].map((post, i) => ({ ...post, sport: post.sport as ClubId, category: 'Training' as const, region: i % 3 === 0 ? 'Selangor' as const : 'Kuala Lumpur' as const, createdAt: 100 - i }));
seedPosts[0] = { ...seedPosts[0], id: 'lin-yu-cycling-intro', memberId: 'lin-yu', sport: 'cycling', text: seedPosts[0]?.text ?? '', time: 'now', likes: 0, category: 'Lifestyle', tags: [{ kind: 'merchant', id: 'justin-cycling-club' }] };
seedPosts.push(
  { id: 'nutrition-note', memberId: 'sophie-tan', sport: 'fitness', category: 'Nutrition', region: 'Kuala Lumpur', text: 'What is in your post-training bowl? Share your favourite recovery meal with the crew.', time: '4h', likes: 46, createdAt: 90 },
  { id: 'gear-note', memberId: 'jason-lim', sport: 'badminton', category: 'Gear Review', region: 'Selangor', image: p.badminton[3], text: 'Court kit check: comfort, grip and freedom to move. What do you look for in a training shirt?', time: '6h', likes: 57, createdAt: 89, tags: [{ kind: 'product', id: 'justin-badminton-club-shirt' }] },
  { id: 'recovery-note', memberId: 'mei-chen', sport: 'running', category: 'Recovery', region: 'Kuala Lumpur', image: p.running[3], text: 'Slow down after the finish line. A little mobility and a relaxed cooldown with the crew.', time: '7h', likes: 83, createdAt: 88, tags: [{ kind: 'event', id: 'e1' }] },
  { id: 'academy-note', memberId: 'kheow-bin-taekwondo-academy', sport: 'taekwondo', category: 'Training', region: 'Kuala Lumpur', image: p.taekwondo[1], text: 'Small steps. Growing confidence. Basic, Poomsae, Kyorugi and Fitness for ages 5–18.', time: '1d', likes: 96, createdAt: 87, tags: [{ kind: 'merchant', id: 'kheow-bin-taekwondo-academy' }] },
);

const ME_KEY = 'justin-member';
export type Me = { name: string; sport: ClubId };
export const MAX_POST_PHOTOS = 20;
export function saveMe(me: Me) { localStorage.setItem(ME_KEY, JSON.stringify(me)); }

export function useCommunity() {
  const publicProfile=useServerFn(getPublicProfile);
  const managed=useQuery({queryKey:['public-managed-profiles'],queryFn:()=>Promise.all(['justin-sports','lin-yu'].map(id=>publicProfile({data:{id}}))),staleTime:60000});
  const { user, account, identity } = useAccount();
  const client = useQueryClient();
  const loadPosts = useServerFn(listCloudPosts);
  const publish = useServerFn(createPost);
  const cloud = useQuery({ queryKey: ['cloud-posts'], queryFn: () => loadPosts(), refetchInterval: 60000 });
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
      const audio = post.audio ? await upload(post.audio, 'audio') : '';
      const result = await publish({ data: { text: post.text, sport: post.sport, category: post.category === 'All' ? 'Lifestyle' : post.category ?? 'Lifestyle', region: post.region ?? '', photos, video, audio, audioName: post.audioName ?? '', tags: post.tags ?? [], ...(identity === 'justin-sports' || identity === 'lin-yu' ? { identity } : {}) } });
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
  const allMembers = [...(meMember ? [meMember] : []), ...displayMembers, ...cloudMembers];
  return { me, meMember, posts: [...cloudPosts, ...seedPosts], error: cloud.error?.message, allMembers, addPost, findMember: (id: string) => allMembers.find(m => m.id === id) };
}
