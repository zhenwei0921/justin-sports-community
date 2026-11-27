import { createFileRoute, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { findMerchant } from '@/lib/catalog';
import { getMemberClub } from '@/lib/member-clubs.functions';
import { isMemberClubId } from '@/lib/member-clubs';
import { clubMerchant } from '@/lib/merchant-profile';
import { MerchantProfileView } from '@/components/merchant-profile';
const clubQuery = (id: string) => queryOptions({ queryKey: ['member-club', id], queryFn: () => getMemberClub({ data: { id } }) });
export const Route = createFileRoute('/merchants/$id')({
  loader: async ({ params, context }) => {
    const merchant = findMerchant(params.id); if (merchant) return { name: merchant.name };
    if (!isMemberClubId(params.id)) throw notFound(); const club = await context.queryClient.ensureQueryData(clubQuery(params.id)); if (!club) throw notFound(); return { name: club.name };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Club'} | JustIn Sports` }, { name: 'description', content: `Posts, events and programmes at ${loaderData?.name ?? 'JustIn Sports'}.` }, { property: 'og:title', content: `${loaderData?.name ?? 'Club'} | JustIn Sports` }, { property: 'og:description', content: 'Discover this sports community and its activities.' }, { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' }] }),
  component: MerchantPage,
});
function MerchantPage() { const { id } = Route.useParams(); if (isMemberClubId(id)) return <MemberClubPage key={id} id={id} />; const m = findMerchant(id); return m ? <MerchantProfileView key={id} merchant={m} /> : null; }
function MemberClubPage({ id }: { id: string }) { const { data: club } = useSuspenseQuery(clubQuery(id)); return club ? <MerchantProfileView key={id} merchant={clubMerchant(club)} club={club} /> : null; }
