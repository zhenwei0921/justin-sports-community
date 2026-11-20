import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Camera, Crown, Loader2, LogOut, UserMinus, UserPlus, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PersonAvatar, PersonLink } from '@/components/person-link';
import { useAccount } from '@/components/account-provider';
import { removeChatFile, uploadChatFile } from '@/components/chat-attachments';
import { groupRights } from '@/lib/group-chat';
import { addGroupMembers, loadGroupCandidates, removeGroupMember, transferGroupOwnership, updateGroup } from '@/lib/group-chat.functions';

type Member = { key: string; name: string; avatar: string; role: string; you: boolean };
export type GroupInfo = { name: string; avatar: string; avatarPath: string; role: string; members: Member[] };

export function GroupSettingsDialog({ open, onOpenChange, groupId, identity, zh, group, onLeave }: { open: boolean; onOpenChange: (v: boolean) => void; groupId: string; identity: string; zh: boolean; group: GroupInfo; onLeave: () => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const { user } = useAccount(); const cache = useQueryClient();
  const save = useServerFn(updateGroup), add = useServerFn(addGroupMembers), remove = useServerFn(removeGroupMember), transfer = useServerFn(transferGroupOwnership), candidates = useServerFn(loadGroupCandidates);
  const rights = groupRights(group.role);
  const [title, setTitle] = useState(group.name); const [photo, setPhoto] = useState<File | null>(null); const [preview, setPreview] = useState('');
  const [adding, setAdding] = useState(false); const [picked, setPicked] = useState<string[]>([]); const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const people = useQuery({ queryKey: ['group-candidates', identity], queryFn: () => candidates({ data: { identity } }), enabled: open && adding });
  const inGroup = new Set(group.members.map(m => m.key));
  const addable = (people.data ?? []).filter(p => !inGroup.has(p.key) && p.name.toLowerCase().includes(search.trim().toLowerCase()));
  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true); setError(''); setDone('');
    try { await fn(); await Promise.all([cache.invalidateQueries({ queryKey: ['group', identity, groupId] }), cache.invalidateQueries({ queryKey: ['groups', identity] })]); setDone(ok); }
    catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); }
    finally { setBusy(false); }
  }
  const saveDetails = () => run(async () => {
    let avatar = group.avatarPath; let uploaded = '';
    try {
      if (photo) { if (!user) throw new Error(t('Please sign in again.', '请重新登录。')); avatar = (await uploadChatFile(photo, `${user.id}/group-chats/${groupId}`)).path; uploaded = avatar; }
      await save({ data: { identity, groupId, title, avatar } }); uploaded = ''; setPhoto(null);
    } finally { if (uploaded) removeChatFile(uploaded); }
  }, t('Group details saved.', '群组资料已保存。'));
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overflow-x-hidden">
      <DialogHeader><DialogTitle>{t('Group settings', '群组设置')}</DialogTitle><DialogDescription>{group.role === 'owner' ? t('You own this group.', '你是本群的群主。') : t('Any member can rename the group, change its photo and add people.', '所有成员都可以修改群名、群头像和邀请成员。')}</DialogDescription></DialogHeader>
      <section className="grid gap-3" aria-label={t('Group details', '群组资料')}>
        <div className="flex items-center gap-4">
          <button type="button" className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-muted" aria-label={t('Change group photo', '更换群头像')} onClick={() => input.current?.click()}>
            {preview || group.avatar ? <img src={preview || group.avatar} alt="" className="h-full w-full object-cover" /> : <Users className="text-primary" size={28} />}
            <span className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"><Camera size={14} /></span>
          </button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label={t('Group photo file', '群头像文件')} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 10 * 1024 * 1024) { setError(t('Photos can be up to 10 MB.', '照片最大 10 MB。')); return; } setPhoto(f); setPreview(URL.createObjectURL(f)); }} />
          <label className="min-w-0 flex-1 text-sm font-medium">{t('Group name', '群组名称')}<Input className="mt-2" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} /></label>
        </div>
        <Button variant="sport" disabled={busy || !title.trim() || (title.trim() === group.name && !photo)} onClick={() => void saveDetails()}>{busy && <Loader2 className="animate-spin" />}{t('Save changes', '保存更改')}</Button>
      </section>
      <section className="grid gap-2" aria-label={t('Members', '成员')}>
        <div className="flex items-center justify-between"><h3 className="font-semibold">{t(`${group.members.length} members`, `${group.members.length} 位成员`)}</h3>{rights.addMembers && <Button size="sm" variant="outline" onClick={() => setAdding(v => !v)}><UserPlus size={16} />{t('Add people', '添加成员')}</Button>}</div>
        {adding && <div className="grid gap-2 rounded-md border border-border p-3">
          <Input aria-label={t('Search people', '搜索成员')} value={search} onChange={e => setSearch(e.target.value)} placeholder={t('Search people', '搜索成员')} />
          <ul className="grid max-h-48 overflow-y-auto">{people.isPending ? <li className="p-2"><Loader2 className="animate-spin" /></li> : !addable.length ? <li className="p-2 text-sm text-muted-foreground">{t('No one else to add.', '没有可添加的人。')}</li> : addable.map(p => { const on = picked.includes(p.key); return <li key={p.key}><button type="button" role="checkbox" aria-checked={on} onClick={() => setPicked(v => on ? v.filter(k => k !== p.key) : [...v, p.key])} className={`flex w-full items-center gap-3 p-2 text-left hover:bg-muted ${on ? 'bg-muted' : ''}`}><PersonAvatar name={p.name} avatar={p.avatar} size={30} /><span className="flex-1 truncate">{p.name}</span>{on && <span className="text-xs text-primary">✓</span>}</button></li>; })}</ul>
          <Button size="sm" variant="sport" disabled={busy || !picked.length} onClick={() => void run(async () => { await add({ data: { identity, groupId, members: picked } }); setPicked([]); setAdding(false); }, t('People added.', '已添加成员。'))}>{t(`Add ${picked.length || ''}`.trim(), `添加 ${picked.length || ''}`.trim())}</Button>
        </div>}
        <ul className="grid border-y border-border">{group.members.map(m => <li key={m.key} className="flex flex-wrap items-center gap-2 border-b border-border py-2 last:border-b-0">
          <span className="min-w-0 flex-1"><PersonLink id={m.key} name={m.you ? `${m.name} (${t('You', '你')})` : m.name} avatar={m.avatar} size={32} /></span>
          {m.role === 'owner' && <span className="inline-flex items-center gap-1 text-xs text-primary"><Crown size={14} />{t('Owner', '群主')}</span>}
          {!m.you && rights.transferOwnership && <Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (window.confirm(t(`Make ${m.name} the group owner? You will become a regular member.`, `将 ${m.name} 设为群主？你将成为普通成员。`))) void run(() => transfer({ data: { identity, groupId, member: m.key } }), t('Ownership transferred.', '已转让群主。')); }}><Crown size={14} />{t('Make owner', '设为群主')}</Button>}
          {!m.you && rights.removeMembers && <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => { if (window.confirm(t(`Remove ${m.name} from the group?`, `将 ${m.name} 移出群组？`))) void run(() => remove({ data: { identity, groupId, member: m.key } }), t('Member removed.', '已移除成员。')); }}><UserMinus size={14} />{t('Remove', '移除')}</Button>}
        </li>)}</ul>
      </section>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {done && <p role="status" className="text-sm text-primary">{done}</p>}
      <Button variant="outline" className="text-destructive" disabled={busy} onClick={onLeave}><LogOut size={16} />{t('Leave group', '退出群组')}</Button>
      {group.role === 'owner' && <p className="text-xs text-muted-foreground">{t('If you leave, ownership passes to the longest-standing member.', '如果你退出，群主将自动转给最早加入的成员。')}</p>}
    </DialogContent>
  </Dialog>;
}
