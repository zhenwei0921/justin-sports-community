import { ClubLevelBadge } from '@/components/club-share-card';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, MapPin, UserPlus } from 'lucide-react';
import { findMerchant, sportName } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';
import { getCommunityBrand, getMemberClub } from '@/lib/member-clubs.functions';
import { useAccount } from '@/components/account-provider';
import { ClubChat } from '@/components/club-chat';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import { z } from 'zod';

const brandQuery = (id: string) => queryOptions({ queryKey: ['community-brand', id], queryFn: () => getCommunityBrand({ data: { id } }) });
const clubQuery = (id: string) => queryOptions({ queryKey: ['member-club', id], queryFn: () => getMemberClub({ data: { id } }) });
export const Route = createFileRoute('/communities/$id')({
  validateSearch: z.object({ tab: z.enum(['forum', 'manage', 'chat', 'feed', 'members', 'events', 'library']).optional().catch(undefined), post: z.string().uuid().optional().catch(undefined), channel: z.string().uuid().optional().catch(undefined) }),
  loader: async ({ params, context }) => {
    const merchant = findMerchant(params.id);
    if (merchant) return { name: merchant.name, sport: merchant.sport, kind: merchant.kind, region: merchant.region, cover: merchant.image ?? '', logo: '' };
    if (!isMemberClubId(params.id)) throw notFound();
    const [club, brand] = await Promise.all([context.queryClient.ensureQueryData(clubQuery(params.id)), context.queryClient.ensureQueryData(brandQuery(params.id))]);
    if (!club) throw notFound();
    return { name: club.name, sport: club.sport, kind: club.kind, region: club.region, cover: brand.cover || club.cover || '', logo: brand.logo || club.logo || '' };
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
  const { name, sport, kind, region, cover, logo } = Route.useLoaderData();
  const { tab, post, channel } = Route.useSearch();
  const { user, requireAccount } = useAccount();
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  return <section className="site-container cc-page">
    <header className="cc-hero">
      {cover && <img src={cover} alt="" className="cc-hero-img" fetchPriority="high" />}
      <div className="cc-hero-body">
        <div className="cc-logo">{logo ? <img src={logo} alt="" /> : name.slice(0, 1)}</div>
        <div className="min-w-0">
          <p className="cc-kicker">{t('Club Community', '俱乐部社群')}</p>
          <h1><Link to="/merchants/$id" params={{ id }}>{name}<ArrowUpRight className="shrink-0" size={20} /></Link></h1>
          <div className="cc-tags"><ClubLevelBadge clubId={id} /><span>{sportName(sport)}</span><span>{kind === 'academy' ? t('Academy', '学院') : t('Club', '俱乐部')}</span><span><MapPin size={12} />{region}</span></div>
        </div>
      </div>
    </header>
    {user ? <ClubChat key={`${id}-${tab ?? ''}-${post ?? ''}-${channel ?? ''}`} clubId={id} clubName={name} initialTab={tab} initialChannel={channel} focusPost={post} /> : <Button variant="sport" onClick={() => requireAccount()}><UserPlus />{t('Sign in to join', '登录后加入')}</Button>}
  </section>;
}
