import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { Heart, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { JoinButton } from '@/components/join-form';
import { clubs, type ClubId } from '@/lib/clubs';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import { useCommunity, type Member, type Post } from '@/lib/members';

export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return member.avatar
    ? <img src={member.avatar} alt={member.name} width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} />
    : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }}>{member.name.charAt(0).toUpperCase()}</span>;
}

export function PostCard({ post, member }: { post: Post; member: Member }) {
  const { t } = useLang();
  const [liked, setLiked] = useState(false);
  const club = clubs.find(c => c.id === post.sport);
  return <article className="feed-card">
    <header className="feed-card-head">
      <Link to="/members/$id" params={{ id: member.id }} className="feed-author"><Avatar member={member} /><span><strong>{member.name}</strong><small>{t(member.badge)} · {post.time}</small></span></Link>
      {club && <span className="feed-tag">{t(club.name)}</span>}
    </header>
    {post.image && <img src={post.image} alt={post.text} className="feed-image" loading="lazy" />}
    <p className="feed-text">{post.text}</p>
    <button type="button" className={`feed-like ${liked ? 'is-liked' : ''}`} onClick={() => setLiked(v => !v)} aria-pressed={liked}><Heart size={18} fill={liked ? 'currentColor' : 'none'} />{post.likes + (liked ? 1 : 0)}</button>
  </article>;
}

export function CommunityFeed() {
  const { t } = useLang();
  const { me, meMember, posts, findMember, addPost } = useCommunity();
  const [filter, setFilter] = useState<ClubId | 'all'>('all');
  const [text, setText] = useState('');
  const shown = posts.filter(p => filter === 'all' || p.sport === filter);
  function onPost(e: FormEvent) {
    e.preventDefault();
    if (!me || !text.trim()) return;
    addPost({ sport: me.sport, text: text.trim().slice(0, 500), image: programmePhotos[me.sport][Math.floor(Math.random() * 4)] ?? '' });
    setText('');
  }
  return <section id="feed" className="section site-container">
    <div className="section-head">
      <div><p className="section-label mb-4">{t('Member feed')}</p><h2 className="section-heading">{t('WHAT THE CREW')} <em>{t('IS UP TO.')}</em></h2></div>
      <p className="section-intro">{t('Check-ins, wins and training moments from members. Tap a name to see their profile.')}</p>
    </div>
    <div className="feed-layout">
      <div className="feed-main">
        {meMember ? <form className="feed-composer" onSubmit={onPost}>
          <Avatar member={meMember} />
          <Textarea value={text} onChange={e => setText(e.target.value)} maxLength={500} rows={2} placeholder={t('Share today’s training…')} aria-label={t('Share today’s training…')} />
          <Button variant="sport" type="submit" disabled={!text.trim()}>{t('Post')}<Send /></Button>
        </form> : <div className="feed-composer feed-guest"><p>{t('Join the community to post your own check-ins.')}</p><JoinButton /></div>}
        <div className="feed-filters">{(['all', ...clubs.map(c => c.id)] as const).map(id => <button key={id} type="button" className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>{id === 'all' ? t('All') : t(clubs.find(c => c.id === id)!.name)}</button>)}</div>
        {shown.map(p => { const m = findMember(p.memberId); return m ? <PostCard key={p.id} post={p} member={m} /> : null; })}
      </div>
    </div>
  </section>;
}
