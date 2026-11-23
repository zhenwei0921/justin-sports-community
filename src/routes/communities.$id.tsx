import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, MessageCircle, UserPlus } from 'lucide-react';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';
import { getMemberClub } from '@/lib/member-clubs.functions';
import { useAccount } from '@/components/account-provider';
import { ClubChat } from '@/components/club-chat';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import { z } from 'zod';

const clubQuery = (id: string) => queryOptions({ queryKey: ['member-club', id], queryFn: () => getMemberClub({ data: { id } }) });
export const Route = createFileRoute('/communities/$id')({
  validateSearch: z.object({ tab: z.enum(['forum', 'manage']).optional().catch(undefined), post: z.string().uuid().optional().catch(undefined) }),
  loader: async ({ params, context }) => {
    const merchant = findMerchant(params.id);
    if (merchant) return { name: merchant.name };
    if (!isMemberClubId(params.id)) throw notFound();
    const club = await context.queryClient.ensureQueryData(clubQuery(params.id));
    if (!club) throw notFound();
    return { name: club.name };
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.name ?? 'Club'} Community | JustIn Sports` },
    { name: 'description', content: `Join the community, forum and group chat at ${loaderData?.name ?? 'JustIn Sports'}.` },
    { property: 'og:title', content: `${loaderData?.name ?? 'Club'} Community | JustIn Sports` },
    { property: 'og:description', content: 'Connect with your club through its member forum and group chat.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: CommunityPage,
});
function CommunityPage() {
  const { id } = Route.useParams();
  const { name } = Route.useLoaderData();
  const { tab, post } = Route.useSearch();
  const { user, requireAccount } = useAccount();
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  return <section className="section site-container">
    <header className="mb-8 grid gap-3">
      <p className="section-label flex items-center gap-2"><MessageCircle size={18} />{t('Our Community', '我们的社群')}</p>
      <h1 className="font-display text-3xl sm:text-4xl break-words"><Link to="/merchants/$id" params={{ id }} className="inline-flex items-center gap-2 hover:text-primary">{name}<ArrowUpRight className="shrink-0" size={24} /></Link></h1>
    </header>
    {user ? <ClubChat key={`${id}-${tab ?? ''}-${post ?? ''}`} clubId={id} initialTab={tab} focusPost={post} /> : <Button variant="sport" onClick={() => requireAccount()}><UserPlus />{t('Sign in to join', '登录后加入')}</Button>}
  </section>;
}