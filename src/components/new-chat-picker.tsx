import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link2, Loader2, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PersonAvatar } from '@/components/person-link';
import { searchChatPeople } from '@/lib/inbox.functions';
import { recipientFromInput } from '@/lib/inbox';

/** Find someone to message by their real name; a pasted profile link still works. */
export function NewChatPicker({ identity, zh, busy, onPick }: { identity: string; zh: boolean; busy: boolean; onPick: (key: string) => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const [text, setText] = useState(''); const [query, setQuery] = useState('');
  useEffect(() => { const id = setTimeout(() => setQuery(text.trim()), 250); return () => clearTimeout(id); }, [text]);
  const link = recipientFromInput(text);
  const search = useServerFn(searchChatPeople);
  const q = useQuery({ queryKey: ['chat-people', identity, query], queryFn: () => search({ data: { identity, query } }), enabled: !!identity && !link, staleTime: 30000 });
  return <div className="new-chat-picker">
    <div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input autoFocus type="search" enterKeyHint="search" aria-label={t('Search people and clubs', '搜索成员或俱乐部')} className="pl-9" value={text} maxLength={200} onChange={e => setText(e.target.value)} placeholder={t('Search by name', '输入名字搜索')} /></div>
    {!query && !link && <p className="new-chat-hint">{t('Suggested', '推荐')}</p>}
    <div className="new-chat-results" role="list" aria-label={t('People you can message', '可以发消息的对象')}>
      {link ? <button type="button" role="listitem" className="new-chat-row" disabled={busy} onClick={() => onPick(link)}><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted"><Link2 size={18} className="text-primary" /></span><span className="min-w-0 flex-1 text-left"><strong className="block truncate">{t('Open chat from this link', '用这个链接开始聊天')}</strong><span className="block truncate text-xs text-muted-foreground">{link}</span></span></button>
        : q.isPending ? <Loader2 aria-label={t('Searching', '搜索中')} className="mx-auto my-4 animate-spin" />
        : q.isError ? <p role="alert" className="new-chat-hint text-destructive">{t('Search is unavailable. Please try again.', '暂时无法搜索，请重试。')}</p>
        : q.data.length ? q.data.map(p => <button key={p.key} type="button" role="listitem" className="new-chat-row" disabled={busy} onClick={() => onPick(p.key)}><PersonAvatar name={p.name} avatar={p.avatar} size={40} /><span className="min-w-0 flex-1 text-left"><strong className="block truncate">{p.name}</strong>{p.badge && <span className="block truncate text-xs text-muted-foreground">{p.badge}</span>}</span></button>)
        : <p className="new-chat-hint">{query ? t(`No one found for “${query}”.`, `找不到“${query}”。`) : t('Type a name to find someone.', '输入名字来查找。')}</p>}
    </div>
  </div>;
}
