import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PersonAvatar } from '@/components/person-link';
import { searchChatPeople } from '@/lib/inbox.functions';
import { eventFields, type FieldValues } from '@/lib/event-fields';

export type PartnerDraft = { name: string; phone: string; fields: FieldValues; userKey?: string; avatar?: string };
export const emptyPartner = (): PartnerDraft => ({ name: '', phone: '', fields: {} });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function MemberSearch({ identity, zh, taken, onPick }: { identity: string; zh: boolean; taken: string[]; onPick: (p: { key: string; name: string; avatar: string }) => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const [text, setText] = useState(''); const [query, setQuery] = useState('');
  useEffect(() => { const id = setTimeout(() => setQuery(text.trim()), 250); return () => clearTimeout(id); }, [text]);
  const search = useServerFn(searchChatPeople);
  const q = useQuery({ queryKey: ['partner-people', identity, query], queryFn: () => search({ data: { identity, query } }), enabled: !!identity && query.length > 0, staleTime: 30000 });
  const results = (q.data ?? []).filter(p => UUID.test(p.key) && !taken.includes(p.key));
  return <div className="ev-partner-search">
    <Input type="search" value={text} placeholder={t('Or find a member by name', '或搜索站内用户')} aria-label={t('Find a member', '搜索站内用户')} onChange={e => setText(e.target.value)} />
    {query && <ul role="list">{results.length ? results.map(p => <li key={p.key}><button type="button" onClick={() => { onPick({ key: p.key, name: p.name, avatar: p.avatar }); setText(''); }}><PersonAvatar name={p.name} avatar={p.avatar} size={32} /><span>{p.name}</span></button></li>) : <li className="text-muted-foreground text-sm">{q.isPending ? '…' : t('No members found', '找不到用户')}</li>}</ul>}
  </div>;
}

/** One extra place: a typed name or a chosen member, an optional phone and optional sign-up details. */
export function PartnerFields({ index, value, onChange, sport, identity, zh, taken }: { index: number; value: PartnerDraft; onChange: (v: PartnerDraft) => void; sport: string; identity: string; zh: boolean; taken: string[] }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const fields = eventFields(sport).filter(f => f.key !== 'waiver');
  const set = (key: string, v: string) => onChange({ ...value, fields: { ...value.fields, [key]: v } });
  return <fieldset className="ev-fields ev-partner">
    <strong>{t(`Partner +${index + 1}`, `同行 +${index + 1}`)}</strong>
    {value.userKey
      ? <div className="ev-partner-picked"><PersonAvatar name={value.name} avatar={value.avatar ?? ''} size={32} /><span>{value.name}</span><button type="button" aria-label={t('Remove member', '取消选择')} onClick={() => { const { userKey: _k, avatar: _a, ...rest } = value; onChange({ ...rest, name: '' }); }}><X size={16} /></button></div>
      : <>
        <label>{t('Name', '姓名')} ({t('optional', '选填')})<Input value={value.name} maxLength={80} onChange={e => onChange({ ...value, name: e.target.value })} /></label>
        <MemberSearch identity={identity} zh={zh} taken={taken} onPick={p => onChange({ ...value, userKey: p.key, name: p.name, avatar: p.avatar })} />
      </>}
    <label>{t('Phone number', '联系电话')} ({t('optional', '选填')})<Input value={value.phone} type="tel" inputMode="tel" placeholder="+60 12-345 6789" onChange={e => onChange({ ...value, phone: e.target.value })} /></label>
    {fields.length > 0 && <details className="ev-partner-details"><summary>{t('Basic details (optional)', '基本详情（选填）')}</summary>
      {fields.map(f => f.type === 'choice' ? <div key={f.key} className="ev-field"><span>{t(f.en, f.zh)}</span><div role="group" aria-label={t(f.en, f.zh)}>{(f.options ?? []).map(o => <button type="button" key={o[0]} aria-pressed={value.fields[f.key] === o[0]} onClick={() => set(f.key, value.fields[f.key] === o[0] ? '' : o[0])}>{t(o[1], o[2])}</button>)}</div></div>
        : f.type === 'check' ? <label key={f.key} className="ev-check"><input type="checkbox" checked={value.fields[f.key] === 'yes'} onChange={e => set(f.key, e.target.checked ? 'yes' : '')} /><span>{t(f.en, f.zh)}</span></label>
          : <label key={f.key}>{t(f.en, f.zh)}<Input value={value.fields[f.key] ?? ''} maxLength={80} {...(f.type === 'tel' ? { type: 'tel', inputMode: 'tel' as const } : {})} onChange={e => set(f.key, e.target.value)} /></label>)}
    </details>}
  </fieldset>;
}
