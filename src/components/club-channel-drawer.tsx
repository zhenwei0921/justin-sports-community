import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Hash, Lock, LogOut, Trash2, UserPlus } from 'lucide-react';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { PersonAvatar } from '@/components/person-link';
import { deleteClubChannel, loadChannelMembers, saveClubChannel, updateChannelMember } from '@/lib/club-chat.functions';

/** Per-channel settings: name, public or private, invited members, moderators, hand-over and delete. */
export function ClubChannelDrawer({ open, onOpenChange, clubId, identity, channelId, zh, onChanged, onGone }: { open: boolean; onOpenChange: (o: boolean) => void; clubId: string; identity: string; channelId: string; zh: boolean; onChanged: () => void; onGone: () => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const load = useServerFn(loadChannelMembers), save = useServerFn(saveClubChannel), del = useServerFn(deleteClubChannel), act = useServerFn(updateChannelMember);
  const qc = useQueryClient(); const key = ['club-channel', clubId, identity, channelId];
  const q = useQuery({ queryKey: key, queryFn: () => load({ data: { clubId, identity, channelId } }), enabled: open && !!channelId });
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [name, setName] = useState<string | null>(null); const [pick, setPick] = useState('');
  async function run(fn: () => Promise<unknown>, gone = false) {
    setBusy(true); setError('');
    try { await fn(); if (gone) { onOpenChange(false); onGone(); } else await qc.invalidateQueries({ queryKey: key }); onChanged(); }
    catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); }
    finally { setBusy(false); }
  }
  const d = q.data; const admin = d?.role === 'admin'; const staff = admin || d?.role === 'moderator';
  const member = (memberKey: string, action: 'add' | 'remove' | 'moderator' | 'member' | 'transfer') => act({ data: { clubId, identity, channelId, memberKey, action } });
  const roleName = (r: string) => r === 'owner' ? t('Channel admin', '频道管理员') : r === 'moderator' || r === 'admin' ? t('Moderator', '协管') : t('Member', '成员');
  const inList = d?.members.some(m => m.key === identity && m.role !== 'owner');
  return <Drawer open={open} onOpenChange={o => { if (!o) { setName(null); setError(''); } onOpenChange(o); }}><DrawerContent><div className="grid max-h-[80dvh] gap-4 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
    <DrawerTitle className="flex items-center gap-2">{d?.private ? <Lock size={18} className="text-primary" /> : <Hash size={18} className="text-primary" />}<span className="truncate">{d?.name ?? t('Channel', '频道')}</span><span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">{d?.private ? t('Private', '私密') : t('Public', '公开')}</span></DrawerTitle>
    <DrawerDescription>{d?.private ? t('Only invited members and club managers can see this channel.', '只有受邀成员和社群管理员能看到这个频道。') : t('Everyone in the club can read and post here.', '社群全体成员都可以在这里查看和发言。')}</DrawerDescription>
    {q.isPending && <p className="text-sm text-muted-foreground">{t('Loading…', '加载中…')}</p>}
    {q.error && <p role="alert" className="text-sm text-destructive">{q.error.message}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {d && admin && <>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const n = (name ?? d.name).trim(); if (n && n !== d.name) void run(() => save({ data: { clubId, identity, channelId, name: n } }).then(() => setName(null))); }}>
        <input className="min-h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3" aria-label={t('Channel name', '频道名称')} maxLength={40} value={name ?? d.name} onChange={e => setName(e.target.value)} />
        <Button type="submit" variant="outline" className="min-h-11" disabled={busy || !(name ?? '').trim() || name === d.name}>{t('Rename', '改名')}</Button>
      </form>
      <label className="flex min-h-11 items-center justify-between gap-3"><span>{t('Private channel', '私密频道')}<small className="block text-muted-foreground">{t('When on, only people you invite can see it.', '开启后只有你邀请的人能看到。')}</small></span><Switch checked={d.private} disabled={busy} onCheckedChange={v => void run(() => save({ data: { clubId, identity, channelId, name: d.name, private: v } }))} /></label>
    </>}
    {d && (d.private || d.members.length > 0) && <>
      <h3 className="font-semibold">{t('Channel members', '频道成员')} · {d.members.length}</h3>
      <ul className="grid gap-2">{d.members.map(m => <li key={m.key} className="grid gap-2 rounded-md border border-border p-2">
        <span className="flex min-w-0 items-center gap-2"><PersonAvatar name={m.name} avatar={m.avatar} size={32} /><span className="min-w-0 flex-1 truncate font-semibold">{m.name}{m.key === identity ? ` (${t('you', '你')})` : ''}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${m.role === 'member' ? 'bg-muted text-muted-foreground' : 'bg-primary/15 text-primary'}`}>{roleName(m.role)}</span></span>
        {m.role !== 'owner' && m.key !== identity && (admin || (staff && m.role === 'member')) && <span className="flex flex-wrap gap-2">
          {admin && <Button size="sm" variant="outline" className="min-h-10" disabled={busy} onClick={() => void run(() => member(m.key, m.role === 'member' ? 'moderator' : 'member'))}>{m.role === 'member' ? t('Make moderator', '设为协管') : t('Remove moderator', '取消协管')}</Button>}
          {admin && <Button size="sm" variant="outline" className="min-h-10" disabled={busy} onClick={() => { if (window.confirm(t(`Hand this channel to ${m.name}? They become its admin.`, `确定把这个频道转让给 ${m.name}？对方将成为频道管理员。`))) void run(() => member(m.key, 'transfer')); }}>{t('Hand over', '转让')}</Button>}
          <Button size="sm" variant="outline" className="min-h-10 text-destructive" disabled={busy} onClick={() => void run(() => member(m.key, 'remove'))}>{t('Remove', '移出')}</Button>
        </span>}
      </li>)}</ul>
      {!d.members.length && <p className="text-sm text-muted-foreground">{t('No one has been invited yet.', '还没有邀请任何人。')}</p>}
    </>}
    {d && staff && d.private && <div className="flex gap-2">
      <select className="min-h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3" aria-label={t('Club member to invite', '要邀请的社群成员')} value={pick} onChange={e => setPick(e.target.value)}><option value="">{d.candidates.length ? t('Choose a club member…', '选择社群成员…') : t('Everyone is already here', '所有成员都已在频道内')}</option>{d.candidates.map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</select>
      <Button className="min-h-11" disabled={busy || !pick} onClick={() => void run(() => member(pick, 'add').then(() => setPick('')))}><UserPlus />{t('Invite', '邀请')}</Button>
    </div>}
    {d && inList && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => { if (window.confirm(t('Leave this channel?', '确定退出这个频道？'))) void run(() => member(identity, 'remove'), d.private); }}><LogOut />{t('Leave channel', '退出频道')}</Button>}
    {d && admin && <Button variant="outline" className="min-h-11 text-destructive" disabled={busy} onClick={() => { if (window.confirm(t(`Delete #${d.name}? Every message in this channel is removed for all members.`, `确定删除 #${d.name}？该频道的全部消息会对所有成员删除。`))) void run(() => del({ data: { clubId, identity, channelId } }), true); }}><Trash2 />{t('Delete channel', '删除频道')}</Button>}
  </div></DrawerContent></Drawer>;
}
