import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  collections, divisionFromPreset, entryTypes, formats, kitItems, newDivisionId, podiumPlaces, podiumRewards, tiers, tournamentConfig, type Choice, type Division, type Tournament,
} from '@/lib/tournament-options';

export type TournamentDraft = Omit<Tournament, 'divisions'> & { divisions: Division[] };
export const emptyTournament = (): TournamentDraft => ({ tier: 'community', divisions: [] });
const label = (c: Choice, zh: boolean) => (zh ? c.zh : c.en);
const num = (v: string) => (v === '' ? undefined : Number(v));

/** Tournament-only sections of the event form: divisions, format and rules, prizes and player kit. */
export function TournamentForm({ sport, zh, value, onChange }: { sport: string; zh: boolean; value: TournamentDraft; onChange: (next: TournamentDraft) => void }) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const config = tournamentConfig(sport);
  const set = (patch: Partial<TournamentDraft>) => onChange({ ...value, ...patch });
  const setDivision = (id: string, patch: Partial<Division>) => set({ divisions: value.divisions.map(d => (d.id === id ? { ...d, ...patch } : d)) });
  const formatList = formats.filter(f => config.formats.includes(f.id));
  type Place = NonNullable<Tournament['podium']>[number]['place'];
  const podium = podiumPlaces.map(p => value.podium?.find(x => x.place === p.id) ?? { place: p.id as Place, cash: '', rewards: [] as string[] });
  const setPodium = (place: string, patch: { cash?: string; rewards?: string[] }) => set({ podium: podium.map(p => (p.place === place ? { ...p, ...patch } : p)) });
  const changeEntry = (d: Division, entry: Division['entry']) => {
    const { teamSize: _drop, ...rest } = d;
    set({ divisions: value.divisions.map(x => (x.id === d.id ? { ...rest, entry, ...(entry === 'team' ? { teamSize: d.teamSize ?? 5 } : {}) } : x)) });
  };
  const kit = value.kit ?? { items: [] as string[] };
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);

  return <>
    <section className="ec-block"><h2>{t('Tournament', '赛事设置')}</h2>
      <label>{t('Tournament level', '赛事级别')} *<select value={value.tier} onChange={e => set({ tier: e.target.value as Tournament['tier'] })}>{tiers.map(x => <option key={x.id} value={x.id}>{label(x, zh)}</option>)}</select></label>
      <label>{t('Registration deadline', '报名截止日期')} *<Input type="date" value={value.regDeadline ?? ''} onChange={e => set({ regDeadline: e.target.value })} required /></label>
    </section>

    <section className="ec-block"><h2>{t('Categories / Divisions', '比赛组别与收费')}</h2>
      {config.presets.length > 0 && <div className="ec-presets" role="group" aria-label={t('Quick presets', '推荐组别预设')}>
        <small>{t('Quick presets', '推荐组别预设')}</small>
        {config.presets.map(p => <button type="button" key={p.name} disabled={value.divisions.some(d => d.name === p.name)} onClick={() => set({ divisions: [...value.divisions, divisionFromPreset(p)] })}>{p.name}</button>)}
      </div>}
      {value.divisions.map(d => <fieldset key={d.id} className="ec-division">
        <div className="ec-division-head"><Input aria-label={t('Division name', '组别名称')} value={d.name} maxLength={80} placeholder={t('Division name', '组别名称')} onChange={e => setDivision(d.id, { name: e.target.value })} />
          <button type="button" className="ec-icon" aria-label={t('Remove division', '删除组别')} onClick={() => set({ divisions: value.divisions.filter(x => x.id !== d.id) })}><Trash2 size={16} /></button></div>
        <div className="phase-form-row">
          <label>{t('Entry type', '参赛形式')}<select value={d.entry} onChange={e => changeEntry(d, e.target.value as Division['entry'])}>{entryTypes.map(x => <option key={x.id} value={x.id}>{label(x, zh)}</option>)}</select></label>
          {d.entry === 'team' ? <label>{t('Players per team', '每队人数')}<Input type="number" min={3} max={12} value={d.teamSize ?? 5} onChange={e => setDivision(d.id, { teamSize: Number(e.target.value) })} /></label>
            : <label>{d.entry === 'pair' ? t('Max pairs', '名额上限 (组)') : t('Max players', '名额上限 (人)')}<Input type="number" min={1} value={d.max} onChange={e => setDivision(d.id, { max: Number(e.target.value) })} /></label>}
        </div>
        {d.entry === 'team' && <label>{t('Max teams', '名额上限 (队)')}<Input type="number" min={1} value={d.max} onChange={e => setDivision(d.id, { max: Number(e.target.value) })} /></label>}
        <div className="phase-form-row">
          <label>{t('Entry fee (RM)', '报名费 (RM)')}<Input type="number" min={0} step="0.01" value={d.fee} onChange={e => setDivision(d.id, { fee: Number(e.target.value) })} /></label>
          <label>{t('Early bird fee (RM)', '早鸟价 (RM)')}<Input type="number" min={0} step="0.01" value={d.earlyFee ?? ''} onChange={e => { const { earlyFee: _a, earlyUntil: _b, ...rest } = d; const v = num(e.target.value); onChange({ ...value, divisions: value.divisions.map(x => (x.id === d.id ? { ...rest, ...(v !== undefined ? { earlyFee: v, ...(d.earlyUntil ? { earlyUntil: d.earlyUntil } : {}) } : {}) } : x)) }); }} /></label>
        </div>
        {d.earlyFee !== undefined && <label>{t('Early bird until', '早鸟截止日期')}<Input type="date" value={d.earlyUntil ?? ''} onChange={e => setDivision(d.id, { earlyUntil: e.target.value })} /></label>}
        <label className="ec-toggle"><span><strong>{t('Club members only', '仅限俱乐部成员')}</strong><small>{t('Only joined members of the hosting club can enter.', '只有主办俱乐部的成员可以报名。')}</small></span>
          <input type="checkbox" role="switch" checked={!!d.clubOnly} onChange={e => setDivision(d.id, { clubOnly: e.target.checked })} /></label>
      </fieldset>)}
      <Button type="button" variant="outline" onClick={() => set({ divisions: [...value.divisions, { id: newDivisionId(), name: '', entry: 'individual', max: 32, fee: 0 }] })}><Plus size={16} />{t('Add custom division', '添加自定义组别')}</Button>
    </section>

    <section className="ec-block"><h2>{t('Format & rules', '赛制与规则')}</h2>
      <label>{t('Tournament format', '赛制')} *<select value={value.format ?? ''} onChange={e => set({ format: e.target.value })} required><option value="">{t('Choose…', '请选择…')}</option>{formatList.map(f => <option key={f.id} value={f.id}>{label(f, zh)}</option>)}</select></label>
      {config.rules.map(f => <label key={f.key}>{zh ? f.zh : f.en}
        {f.options ? <select value={value.rules?.[f.key] ?? ''} onChange={e => set({ rules: { ...value.rules, [f.key]: e.target.value } })}><option value="">–</option>{f.options.map(o => <option key={o} value={o}>{o}</option>)}</select>
          : <Input value={value.rules?.[f.key] ?? ''} maxLength={160} onChange={e => set({ rules: { ...value.rules, [f.key]: e.target.value } })} />}</label>)}
      <label>{t('House rules & regulations', '赛事规程与补充规则')}<Textarea value={value.houseRules ?? ''} maxLength={3000} rows={4} placeholder={t('e.g. 10 minutes late = walkover; no refunds', '例如：迟到 10 分钟判弃权；不设退款')} onChange={e => set({ houseRules: e.target.value })} /></label>
      <label>{t('Rules & regulations PDF link', '比赛规程 PDF 链接')}<Input type="url" value={value.rulesUrl ?? ''} placeholder="https://" onChange={e => set({ rulesUrl: e.target.value })} /></label>
    </section>

    <details className="ec-fold"><summary><span>{t('Prizes & Player kit', '奖金与物资')}<small>{t('Optional', '选填')}</small></span><ChevronDown size={18} aria-hidden="true" /></summary><div className="ec-fold-body">
    <section className="ec-block"><h2>{t('Prizes', '奖项设置')}</h2>
      <label>{t('Total prize pool', '总奖金 / 奖品价值')}<Input value={value.prizePool ?? ''} maxLength={60} placeholder="RM 5,000" onChange={e => set({ prizePool: e.target.value })} /></label>
      {podiumPlaces.map(p => { const row = podium.find(x => x.place === p.id); return <div key={p.id} className="ec-podium"><strong>{label(p, zh)}</strong>
        <Input aria-label={`${label(p, zh)} ${t('cash', '现金')}`} value={row?.cash ?? ''} maxLength={40} placeholder={t('Cash (e.g. RM 1,000)', '现金 (如 RM 1,000)')} onChange={e => setPodium(p.id, { cash: e.target.value })} />
        <div className="ec-chips" role="group">{podiumRewards.map(r => <button type="button" key={r.id} aria-pressed={!!row?.rewards?.includes(r.id)} onClick={() => setPodium(p.id, { rewards: toggle(row?.rewards ?? [], r.id) })}>{label(r, zh)}</button>)}</div></div>; })}
      {(value.specials ?? []).map((s, i) => <div key={i} className="ec-division-head"><Input aria-label={t('Special award', '特别奖')} value={s.name} maxLength={60} placeholder={t('Special award (e.g. MVP)', '特别奖 (如 MVP)')} onChange={e => set({ specials: (value.specials ?? []).map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
        <Input aria-label={t('Prize', '奖品')} value={s.prize ?? ''} maxLength={80} placeholder={t('Prize', '奖品')} onChange={e => set({ specials: (value.specials ?? []).map((x, k) => (k === i ? { ...x, prize: e.target.value } : x)) })} />
        <button type="button" className="ec-icon" aria-label={t('Remove', '删除')} onClick={() => set({ specials: (value.specials ?? []).filter((_, k) => k !== i) })}><Trash2 size={16} /></button></div>)}
      <Button type="button" variant="outline" onClick={() => set({ specials: [...(value.specials ?? []), { name: '' }] })}><Plus size={16} />{t('Add special award', '添加特别奖')}</Button>
    </section>

    <section className="ec-block"><h2>{t('Player kit', '参赛包与物资')}</h2>
      <div className="ec-chips" role="group" aria-label={t('Player kit', '参赛包与物资')}>{kitItems.map(k => <button type="button" key={k.id} aria-pressed={kit.items.includes(k.id)} onClick={() => set({ kit: { ...kit, items: toggle(kit.items, k.id) } })}>{label(k, zh)}</button>)}</div>
      {kit.items.some(i => i === 'jersey' || i === 'tee') && <p className="ec-hostline">{t('Players will be asked for a size (XS – 3XL) when they sign up.', '选手报名时会选择尺码 (XS – 3XL)。')}</p>}
      {(kit.items.length > 0 || (kit.custom?.length ?? 0) > 0) && <label>{t('Kit collection', '物资领取方式')}<select value={kit.collection ?? 'event-day'} onChange={e => set({ kit: { ...kit, collection: e.target.value as 'event-day' | 'pre-event' } })}>{collections.map(x => <option key={x.id} value={x.id}>{label(x, zh)}</option>)}</select></label>}
      {kit.items.includes('meal') && <p className="ec-hostline">{t('Players will choose Halal / Non-Halal / Vegetarian when they sign up.', '选手报名时会选择饮食忌口 (清真 / 非清真 / 素食)。')}</p>}
      {kit.items.includes('cert') && <p className="ec-hostline">{t("E-certificates use the player's full name from sign-up.", '电子证书使用选手报名时填写的真实全名。')}</p>}
      {kit.items.includes('bib') && <p className="ec-hostline">{t('Each entry gets an Athlete Pass QR in Me → My Tickets.', '每位选手会在「我的 → 我的票券」获得参赛证二维码。')}</p>}
      <label>{t('Custom kit items (comma separated)', '自定义物资 (用逗号分隔)')}<input value={(kit.custom ?? []).join(', ')} placeholder={t('Swim cap, Custom bottle', '泳帽, 定制水壶')} onChange={e => set({ kit: { ...kit, custom: e.target.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 6) } })} /></label>
    </section>
    </div></details>
  </>;
}
