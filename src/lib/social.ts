import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { getMyPostState, toggleLike, toggleSave, toggleSeedSave, toggleFollow, getFollowCounts } from '@/lib/posts.functions';
import { seedPosts } from './seed-posts';

/** Likes, saves and follows of the active identity; switching identity switches the whole activity set. */
export function useSocial() {
  const { user, actor, requireAccount } = useAccount();
  const client = useQueryClient();
  const load = useServerFn(getMyPostState);
  const like = useServerFn(toggleLike);
  const save = useServerFn(toggleSave);
  const seedSave = useServerFn(toggleSeedSave);
  const follow = useServerFn(toggleFollow);
  const query = useQuery({ queryKey: ['social', actor], queryFn: () => load({ data: { identity: actor } }), enabled: !!user && !!actor, retry: false });
  async function change(kind: 'like' | 'save' | 'follow', key: string, active: boolean) {
    if (!requireAccount() || !actor) return;
    if (kind === 'follow') await follow({ data: { key, active, identity: actor } });
    else await (kind === 'like' ? like : seedPosts.some(p => p.id === key) ? seedSave : save)({ data: { postId: key, active, identity: actor } });
    await Promise.all(['social', 'cloud-posts', 'seed-like-counts', 'follow-counts', 'follow-list'].map(k => client.invalidateQueries({ queryKey: [k] })));
  }
  return { liked: query.data?.liked ?? [], saved: query.data?.saved ?? [], followed: query.data?.followed ?? [], change, error: query.error?.message };
}

export function useFollowCounts(key: string) {
  const load = useServerFn(getFollowCounts);
  return useQuery({ queryKey: ['follow-counts', key], queryFn: () => load({ data: { key } }) });
}
