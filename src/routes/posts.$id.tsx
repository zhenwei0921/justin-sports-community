import { useGoBack } from '@/hooks/use-go-back';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PostCard } from '@/components/community-post';
import { merchants } from '@/lib/catalog';
import { useCommunity } from '@/lib/members';
import { useCommunityText } from '@/lib/community';

export const Route = createFileRoute('/posts/$id')({
  head: () => ({ meta: [
    { title: 'Post | JustIn Sports Community' },
    { name: 'description', content: 'View this post, its photos and comments on the JustIn Sports community.' },
    { property: 'og:title', content: 'Post | JustIn Sports Community' },
    { property: 'og:description', content: 'A moment shared on the JustIn Sports community.' },
    { property: 'og:type', content: 'article' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: PostPage,
});

function PostPage() {
  const goBack = useGoBack();
  const { id } = Route.useParams();
  const t = useCommunityText();
  const { posts, findMember } = useCommunity();
  const post = posts.find(p => p.id === id && !p.archived);
  const merchant = post ? merchants.find(m => m.id === post.memberId) : undefined;
  const member = post ? findMember(post.memberId) ?? (merchant ? { id: merchant.id, name: merchant.name, handle: `@${merchant.id}`, badge: 'Academy', bio: merchant.bio, clubs: [], avatar: merchant.image ?? '', sessions: 0, followers: merchant.followers, following: 0 } : undefined) : undefined;
  return <section className="site-container section max-w-2xl">
    <Button variant="ghost" className="mb-4" onClick={goBack}><ArrowLeft size={18} />{t('Back')}</Button>
    {post && member ? <PostCard post={post} member={member} manage detail /> : <p className="text-muted-foreground py-8">{t('Loading…')}</p>}
  </section>;
}
