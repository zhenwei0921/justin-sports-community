import { Headphones, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { linYuSongs } from '@/lib/music';
import { useLang } from '@/lib/i18n';
import portrait from '@/assets/lin-yu-home-1.jpg';

export function MemberMusic() {
  const { t } = useLang();
  return <section className="profile-music" aria-label={t('Music')}>
    <div className="music-heading"><Headphones size={24} /><h2>{t('Featured songs')}</h2></div>
    {linYuSongs.map((song, index) => <article className="music-song" key={song.id}>
      <img className="music-cover" src={portrait} alt="林雨" width={80} height={80} />
      <div className="music-song-info">
        <div className="music-song-title"><span className="music-song-number">0{index + 1}</span><h3>{song.title}</h3></div>
        <p className="music-artist">{song.artist}</p>
        <Button asChild variant="link" className="music-source"><a href={song.shareUrl} target="_blank" rel="noopener noreferrer">{t('Listen on Mureka')}<ExternalLink size={14} /></a></Button>
      </div>
    </article>)}
  </section>;
}