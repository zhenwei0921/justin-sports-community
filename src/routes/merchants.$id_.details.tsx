import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { findMerchant, type Merchant } from '@/lib/catalog';
import { getMemberClub } from '@/lib/member-clubs.functions';
import { isMemberClubId, type MemberClub } from '@/lib/member-clubs';
import { clubMerchant, ownsClubProfile } from '@/lib/merchant-profile';
import { useAccount } from '@/components/account-provider';
import { usePageOverrides, EditManagedPageButton } from '@/components/managed-page-editor';
import { withPageOverride, isManagedPage } from '@/lib/managed-pages';
import { EditClubButton } from '@/components/club-profile-form';
import { ProfileDetailsPanel } from '@/components/profile-details';
import { ProfileAlbumEditor } from '@/components/profile-album-editor';
import { emptyDetails } from '@/lib/profile-details';
import { Button } from '@/components/ui/button';
const clubQuery = (id: string) => queryOptions({ queryKey: ['member-club', id], queryFn: () => getMemberClub({ data: { id } }) });
export const Route = createFileRoute('/merchants/$id_/details')({
  loader: async ({ params, context }) => { const m = findMerchant(params.id); if (m) return { name: m.name }; if (!isMemberClubId(params.id)) throw notFound(); const c = await context.queryClient.ensureQueryData(clubQuery(params.id)); if (!c) throw notFound(); return { name: c.name }; },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Club'} — Details & Album | JustIn Sports` }, { name: 'description', content: 'About, location, opening hours, facilities, coaches and photos of this sports community.' }, { property: 'og:title', content: `${loaderData?.name ?? 'Club'} — Details | JustIn Sports` }, { property: 'og:description', content: 'Explore the venue, training details and independent photo album.' }, { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary' }] }), component: MerchantDetails,
});
function MerchantDetails() { const { id } = Route.useParams(); if (isMemberClubId(id)) return <ClubDetails id={id} />; const m = findMerchant(id); return m ? <DetailsBody merchant={m} /> : null; }
function ClubDetails({ id }: { id: string }) { const { data: club } = useSuspenseQuery(clubQuery(id)); return club ? <DetailsBody merchant={clubMerchant(club)} club={club} /> : null; }
function DetailsBody({ merchant: original, club }: { merchant: Merchant & { cover?: string }; club?: MemberClub }) {
  const { actor, user, account } = useAccount(); const overrides = usePageOverrides(); const m = withPageOverride(original, overrides.get(original.id)); const own = club ? ownsClubProfile(club, user?.id) : !!user && !!account?.identities.some(i => i.id === 'justin-sports') && isManagedPage(m.id);
  const fallback = { ...emptyDetails('venue'), address: m.address, hours: m.hours ? [{ day: '', time: m.hours }] : [], sports: [m.sport] };
  const member = { id: m.id, name: m.name, handle: '@' + m.id, badge: m.kind, bio: m.bio, clubs: [], avatar: m.image ?? '', sessions: 0, followers: 0, following: 0 };
  return <section className="section site-container member-about"><Button variant="outline" asChild><Link to="/merchants/$id" params={{ id: m.id }}><ArrowLeft />{m.name}</Link></Button><p className="section-label mt-6">Details</p><h1 className="section-heading break-words">{m.name}</h1>
    <section className="my-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">About</h2>{own && (club ? <EditClubButton club={club} /> : <EditManagedPageButton id={m.id} showHeadline={false} image={findMerchant(m.id)?.image ?? ''} current={{ name: m.name, headline: '', bio: m.bio }} />)}</div><p className="whitespace-pre-wrap mt-3">{m.bio}</p></section>
    <ProfileDetailsPanel key={m.id} id={m.id} kind="venue" own={own} fallback={fallback} /><ProfileAlbumEditor key={m.id + "-album"} member={member} posts={[]} independent editable={own} />
  </section>;
}
