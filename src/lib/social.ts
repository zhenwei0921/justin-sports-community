import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { getMyPostState, toggleLike, toggleSave, toggleSeedSave, toggleFollow, getFollowCounts } from '@/lib/posts.functions';
import { seedPosts } from './seed-posts';

export function useSocial() {
  const { user, requireAccount } = useAccount();
  const client = useQueryClient();
  const load = useServerFn(getMyPostState);
  const like = useServerFn(toggleLike);
  const save = useServerFn(toggleSave);
  const seedSave = useServerFn(toggleSeedSave);
  const follow = useServerFn(toggleFollow);
  const query = useQuery({ queryKey: ['social', user?.id], queryFn: () => load(), enabled: !!user, retry: false });
  async function change(kind: 'like' | 'save' | 'follow', key: string, active: boolean) {
    if (!requireAccount()) return;
    if (kind === 'follow') await follow({ data: { key, active } });
    else await (kind === 'like' ? like : seedPosts.some(p => p.id === key) ? seedSave : save)({ data: { postId: key, active } });
    await Promise.all(['social', 'cloud-posts', 'follow-counts'].map(key => client.invalidateQueries({ queryKey: [key] })));
  }
  return { liked: query.data?.liked ?? [], saved: query.data?.saved ?? [], followed: query.data?.followed ?? [], change, error: query.error?.message };
}

export function useFollowCounts(key: string) {
  const load = useServerFn(getFollowCounts);
  return useQuery({ queryKey: ['follow-counts', key], queryFn: () => load({ data: { key } }) });
}