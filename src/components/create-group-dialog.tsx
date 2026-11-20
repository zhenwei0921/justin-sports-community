import { useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, Loader2, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PersonAvatar } from '@/components/person-link';
import { createGroupChat, loadGroupCandidates } from '@/lib/group-chat.functions';

type Source = 'all' | 'following' | 'follower' | 'club';

export function CreateGroupDialog({ open, onOpenChange, identity, zh, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; identity: string; zh: boolean; onCreated: (id: string) => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const load = useServerFn(loadGroupCandidates); const create = useServerFn(createGroupChat);
  const q = useQuery({ queryKey: ['group-candidates', identity], queryFn: () => load({ data: { identity } }), enabled: open && !!identity });
  const [title, setTitle] = useState(''); const [search, setSearch] = useState(''); const [source, setSource] = useState<Source>('all');
  const [picked, setPicked] = useState<string[]>([]); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const list = useMemo(() => (q.data ?? []).filter(p => (source === 'all' || p.sources.includes(source)) && p.name.toLowerCase().includes(search.trim().toLowerCase())), [q.data, source, search]);
  const toggle = (key: string) => setPicked(v => v.includes(key) ? v.filter(k => k !== key) : v.length >= 49 ? v : [...v, key]);
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return;
    if (!title.trim()) { setError(t('Name your group.', '请填写群组名称。')); return; }
    if (!picked.length) { setError(t('Choose at least one person.', '请至少选择一位成员。')); return; }
    setBusy(true); setError('');
    try { const r = await create({ data: { identity, title, members: picked } }); setTitle(''); setPicked([]); setSearch(''); onOpenChange(false); onCreated(r.id); }
    catch (err) { setError(err instanceof Error ? err.message : t('The group could not be created.', '无法创建群组。')); }
    finally { setBusy(false); }
  }
  const filters: [Source, string][] = [['all', t('All', '全部')], ['following', t('Following', '关注中')], ['follower', t('Followers', '粉丝')], ['club', t('Club members', '社团成员')]];
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <form onSubmit={submit} className="grid gap-4">
        <DialogHeader><DialogTitle>{t('New group', '新建群组')}</DialogTitle><DialogDescription>{t('Pick people you follow, your followers or members of your clubs.', '从关注的人、粉丝或社团成员中选择。')}</DialogDescription></DialogHeader>
        <label className="text-sm font-medium">{t('Group name', '群组名称')}<Input className="mt-2" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} placeholder={t('Sunday long run', '周日长跑')} /></label>
        <div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input aria-label={t('Search people', '搜索成员')} className="pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('Search people', '搜索成员')} /></div>
        <div className="flex flex-wrap gap-2">{filters.map(([k, label]) => <Button key={k} type="button" size="sm" variant={source === k ? 'default' : 'outline'} onClick={() => setSource(k)}>{label}</Button>)}</div>
        <p className="text-xs text-muted-foreground">{t(`${picked.length} selected`, `已选 ${picked.length} 人`)}</p>
        <ul className="grid max-h-72 overflow-y-auto border-y border-border" aria-label={t('People', '成员')}>
          {q.isPending ? <li className="p-4"><Loader2 className="animate-spin" /></li> : !list.length ? <li className="p-4 text-sm text-muted-foreground">{t('No people found. Follow members or join a club first.', '没有找到成员，请先关注会员或加入社团。')}</li> : list.map(p => { const on = picked.includes(p.key); return <li key={p.key}>
            <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(p.key)} className={`flex w-full items-center gap-3 p-3 text-left hover:bg-muted ${on ? 'bg-muted' : ''}`}>
              <PersonAvatar name={p.name} avatar={p.avatar} size={36} />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block truncate text-xs text-muted-foreground">{p.sources.map(s => s === 'following' ? t('Following', '关注中') : s === 'follower' ? t('Follower', '粉丝') : t('Club member', '社团成员')).join(' · ')}</span></span>
              <span className={`grid h-6 w-6 place-items-center rounded-full border ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{on && <Check size={14} />}</span>
            </button></li>; })}
        </ul>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('Cancel', '取消')}</Button><Button type="submit" variant="sport" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{t('Create group', '创建群组')}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
