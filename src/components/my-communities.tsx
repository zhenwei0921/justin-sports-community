import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Clock, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { findMerchant } from '@/lib/catalog';
import { loadMyClubs } from '@/lib/club-chat.functions';
import { useLang } from '@/lib/i18n';

export function MyCommunities() {
  const { lang } = useLang();
  const t = (en: string, zh: string) => (lang === 'zh' ? zh : en);
  const load = useServerFn(loadMyClubs);
  const q = useQuery({ queryKey: ['my-clubs'], queryFn: () => load() });
  if (q.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  if (q.error) return <p role="alert">{q.error.message}</p>;
  const list = q.data!.map(m => ({ ...m, club: findMerchant(m.clubId) })).filter(m => m.club);
  if (!list.length) return <div className="grid justify-items-start gap-3 text-muted-foreground"><p>{t("You haven't joined a club yet.", '你还没有加入任何社团。')}</p><Button asChild variant="sportOutline"><Link to="/arena">{t('Find a club', '寻找社团')}</Link></Button></div>;
  return <ul className="grid max-w-3xl gap-2">{list.map(({ clubId, status, club }) => <li key={clubId}>
    <Link to="/merchants/$id" params={{ id: clubId }} className="flex items-center gap-3 rounded-md border border-border p-3 hover:bg-muted">
      {club!.image ? <img src={club!.image} alt="" className="h-12 w-12 rounded-full object-cover" /> : <Users className="text-primary" />}
      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{club!.name}</span><span className="block text-xs text-muted-foreground">{club!.kind === 'academy' ? t('Academy', '学院') : t('Club', '社团')} · {club!.region}</span></span>
      {status === 'pending' ? <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock size={14} />{t('Waiting for approval', '待审核')}</span> : <span className="text-xs text-primary">{t('Member', '成员')}</span>}
    </Link>
  </li>)}</ul>;
}
