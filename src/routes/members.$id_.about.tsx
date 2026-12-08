import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Pencil, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Textarea } from '@/components/ui/textarea';
import { useAccount } from '@/components/account-provider';
import { updateAbout } from '@/lib/account.functions';
import { ProfileAlbumEditor } from '@/components/profile-album-editor';
import { Button } from '@/components/ui/button';
import { useCommunity } from '@/lib/members';
import { useCommunityText } from '@/lib/community';
import brandVideo from '@/assets/lin-yu-hero-video.mp4.asset.json';
import { getPublicProfile } from '@/lib/public-profile.functions';
import { albumGroups } from '@/components/lin-yu-album';
import { ProfileDetailsPanel } from '@/components/profile-details';
import { detailKindFor } from '@/lib/profile-details';
export const Route = createFileRoute('/members/$id_/about')({
  loader: ({ params }) => getPublicProfile({ data: { id: params.id } }),
  head: ({ params }) => ({ meta: [
    { title: `${params.id === 'lin-yu' ? 'Lin Yu' : 'Member'} — About & Album | JustIn Sports` },
    { name: 'description', content: 'Explore the story and photo albums behind a JustIn Sports community member.' },
    { property: 'og:title', content: `${params.id === 'lin-yu' ? 'Lin Yu' : 'Member'} — About & Album | JustIn Sports` },
    { property: 'og:description', content: 'Sport, lifestyle and photo collections from the JustIn Sports community.' },
    { property: 'og:type', content: 'profile' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: MemberAbout,
});
function MemberAbout() {
  const { id } = Route.useParams(); const { findMember, posts } = useCommunity(); const t = useCommunityText();
  const publicMember=Route.useLoaderData();const example=findMember(id);
  const member = publicMember ? { ...publicMember, ...(example ? {clubs:example.clubs,avatar:publicMember.avatar || example.avatar}: {}) } : example;
  if (!member) return <section className="section site-container"><h1>{t('MEMBER NOT FOUND.')}</h1></section>;
  return <section className="section site-container member-about"><Button variant="outline" asChild><Link to="/members/$id" params={{ id }}><ArrowLeft />{member.name}</Link></Button><p className="section-label">{t('Details')}</p><h1 className="section-heading">{member.name}</h1><AboutBlock id={id} bio={member.bio} /><DetailsSection id={id} label={member.badge} />{id === 'lin-yu' && <video className="member-about-cover" src={brandVideo.url} poster={albumGroups[0]?.slides[0]?.src} controls playsInline preload="none" />}{id === 'lin-yu' && <Link to="/lin-yu" className="amb-album-btn mt-6">{t('Open the official album')} <ArrowRight size={18} /></Link>}<ProfileAlbumEditor key={id} member={member} posts={posts.filter(p => p.memberId === id)} /></section>;
}

function AboutBlock({ id, bio }: { id: string; bio: string }) {
  const t = useCommunityText(); const { user, account, identity } = useAccount();
  const own = !!user && (identity || user.id) === id && (id === user.id || !!account?.identities.some(i => i.id === id));
  const [edit, setEdit] = useState(false); const [text, setText] = useState(bio); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const save = useServerFn(updateAbout); const router = useRouter(); const client = useQueryClient();
  async function submit() { setBusy(true); setError(''); try { await save({ data: { id, bio: text } }); await client.invalidateQueries(); await router.invalidate(); setEdit(false); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); } finally { setBusy(false); } }
  return <div className="mt-4"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{t('About')}</h2>{own && !edit && <Button variant="outline" size="sm" onClick={() => { setText(bio); setEdit(true); }}><Pencil />{t('Edit')}</Button>}</div>
    {edit ? <div className="mt-3 grid gap-3 max-w-2xl"><Textarea aria-label="About" value={text} maxLength={1500} rows={6} onChange={e => setText(e.target.value)} />{error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex flex-wrap gap-3"><Button variant="sport" disabled={busy} onClick={() => void submit()}>{busy ? <Loader2 className="animate-spin" /> : <Check />}{t('Save')}</Button><Button variant="ghost" onClick={() => setEdit(false)}>{t('Cancel')}</Button></div></div> : <p>{t(bio)}</p>}</div>;
}

function DetailsSection({ id, label }: { id: string; label: string }) {
  const { user, account, identity } = useAccount();
  const own = !!user && (identity || user.id) === id && (id === user.id || !!account?.identities.some(i => i.id === id));
  const kind = detailKindFor(id === 'justin-sports' ? 'club' : label);
  return <ProfileDetailsPanel key={`${id}-${kind}`} id={id} kind={kind} own={own} />;
}
