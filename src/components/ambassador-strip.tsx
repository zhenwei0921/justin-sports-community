import { Link } from '@tanstack/react-router';
import { Images, MessageCircle, ChevronRight } from 'lucide-react';
import home1 from '@/assets/lin-yu-home-1.jpg';
import home2 from '@/assets/lin-yu-home-2.jpg';
import home5 from '@/assets/lin-yu-home-5.jpg';
import home6 from '@/assets/lin-yu-home-6.jpg';

/** Header of the Community "AI Ambassador" topic: Lin Yu's official album and her AI chat. */
export function AmbassadorStrip({ zh }: { zh: boolean }) {
  return <aside className="ambassador-strip" aria-label={zh ? 'AI 代言人林雨' : 'AI Ambassador Lin Yu'}>
    <div className="ambassador-strip-head"><img src={home1} alt="" width={48} height={48} /><div><strong>{zh ? '林雨 Lin Yu' : 'Lin Yu'}</strong><span>{zh ? 'JustIn Sports AI 代言人' : 'JustIn Sports AI Ambassador'}</span></div>
      <Link to="/lin-yu-chat" className="ambassador-strip-chat"><MessageCircle size={16} />{zh ? '和林雨聊天' : 'Chat with Lin Yu AI'}</Link></div>
    <Link to="/lin-yu" className="ambassador-strip-album" aria-label={zh ? '查看林雨完整相册' : 'View Lin Yu full album'}>
      <div className="ambassador-strip-photos">{[home2, home5, home6, home1].map((src, i) => <img key={i} src={src} alt="" loading="lazy" width={72} height={96} />)}</div>
      <span><Images size={16} />{zh ? '完整相册' : 'Full album'}<ChevronRight size={16} /></span>
    </Link>
  </aside>;
}
