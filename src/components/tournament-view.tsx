import { Link } from '@tanstack/react-router';
import { Download, Gift, Lock, Medal, Trophy, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { EventView } from '@/lib/event-registration';
import {
  choiceText, collections, currentFee, dietOptions, divisionEntryLabel, earlyBirdActive, formatLabel, kitItems, podiumPlaces, podiumRewards, registrationClosed, tiers, tournamentConfig, type Division, type Tournament,
} from '@/lib/tournament-options';

export type Entrant = { division: string; label: string; members: string[] };
export type Tab = 'overview' | 'categories' | 'participants' | 'draw';

/** Hero numbers shown under the title: prize pool and how long registration stays open. */
export function TournamentHero({ tour, zh, now }: { tour: Tournament; zh: boolean; now: number | null }) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const deadline = tour.regDeadline ? Date.parse(`${tour.regDeadline.slice(0, 10)}T23:59:59+08:00`) : NaN;
  const left = now !== null && !Number.isNaN(deadline) ? Math.ceil((deadline - now) / 86_400_000) : null;
  const closed = registrationClosed(tour, now ?? 0) && now !== null;
  return <div className="tn-hero">
    <span className={`tn-count${closed ? ' is-closed' : ''}`}>{left === null ? '' : closed ? t('Registration closed', '报名已截止') : left <= 0 ? t('Registration closes today', '今天截止报名') : t(`Registration closes in ${left} day${left > 1 ? 's' : ''}`, `${left} 天后截止报名`)}</span>
    {tour.prizePool && <span className="tn-prize"><Trophy size={15} />{t('Total prize pool', '总奖金')}: <strong>{tour.prizePool}</strong></span>}
  </div>;
}

/** Overview / Categories / Participants / Draw & Schedule. */
export function TournamentTabs({ event, tour, zh, now, entrants, mineDivision, onRegister, canEnter, tab, onTab }: {
  tab: Tab; onTab: (t: Tab) => void; event: EventView; tour: Tournament; zh: boolean; now: number | null; entrants: Entrant[]; mineDivision: string | null; onRegister: (division: Division) => void; canEnter: boolean;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const config = tournamentConfig(event.sport);
  const tabs: [Tab, string][] = [['overview', t('Overview', '赛事概览')], ['categories', t('Categories', '组别与报名')], ['participants', t('Participants', '参赛名单')], ['draw', t('Draw & Schedule', '签表与赛程')]];
  const used = (d: Division) => entrants.filter(e => e.division === d.id).length;
  const podium = podiumPlaces.map(p => ({ p, row: tour.podium?.find(x => x.place === p.id) })).filter(x => x.row && (x.row.cash || x.row.rewards?.length));
  const kit = tour.kit?.items ?? [];
  const hasKit = kit.length > 0 || (tour.kit?.custom?.length ?? 0) > 0;
  const rules = config.rules.flatMap(f => { const v = tour.rules?.[f.key]; return v ? [{ label: zh ? f.zh : f.en, value: v }] : []; });

  return <div className="tn">
    <nav className="tn-tabs" role="tablist" aria-label={t('Tournament sections', '赛事栏目')}>{tabs.map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : ''} onClick={() => onTab(id)}>{name}</button>)}</nav>

    {tab === 'overview' && <div className="tn-panel">
      {event.description && <p className="ev-desc">{event.description}</p>}
      <dl className="tn-facts">
        <div><dt>{t('Level', '赛事级别')}</dt><dd>{choiceText(tiers, tour.tier, zh)}</dd></div>
        {tour.format && <div><dt>{t('Format', '赛制')}</dt><dd>{formatLabel(tour.format, zh)}</dd></div>}
        {rules.map(r => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
        {tour.regDeadline && <div><dt>{t('Registration deadline', '报名截止')}</dt><dd>{tour.regDeadline}</dd></div>}
      </dl>
      {(podium.length > 0 || (tour.specials?.length ?? 0) > 0) && <section><h2><Medal size={16} />{t('Prizes', '奖项')}</h2>
        <ul className="tn-list">{podium.map(({ p, row }) => <li key={p.id}><strong>{zh ? p.zh : p.en}</strong><span>{[row?.cash, ...(row?.rewards ?? []).map(r => choiceText(podiumRewards, r, zh))].filter(Boolean).join(' · ')}</span></li>)}
          {(tour.specials ?? []).map((s, i) => <li key={i}><strong>{s.name}</strong><span>{s.prize}</span></li>)}</ul></section>}
      {hasKit && <section><h2><Gift size={16} />{t('Player kit', '参赛包')}</h2>
        <ul className="tn-list"><li><strong>{t('Includes', '包含')}</strong><span>{[...kit.map(k => choiceText(kitItems, k, zh)), ...(tour.kit?.custom ?? [])].filter(Boolean).join(' · ')}</span></li>
          {tour.kit?.collection && <li><strong>{t('Collection', '领取方式')}</strong><span>{choiceText(collections, tour.kit.collection, zh)}</span></li>}
          {kit.includes('meal') && <li><strong>{t('Meal options', '餐食选项')}</strong><span>{dietOptions.map(d => zh ? d.zh : d.en).join(' · ')}</span></li>}</ul></section>}
      {(tour.houseRules || tour.rulesUrl) && <section><h2>{t('Rules & regulations', '赛事规程')}</h2>{tour.houseRules && <p className="tn-rules">{tour.houseRules}</p>}
        {tour.rulesUrl && <Button asChild variant="outline" size="sm"><a href={tour.rulesUrl} target="_blank" rel="noreferrer"><Download />{t('Download rules (PDF)', '下载赛事规程 (PDF)')}</a></Button>}</section>}
    </div>}

    {tab === 'categories' && <div className="tn-panel" id="tn-categories"><ul className="tn-cards">{tour.divisions.map(d => {
      const taken = used(d); const full = taken >= d.max; const fee = currentFee(d, now ?? 0); const mine = mineDivision === d.id;
      return <li key={d.id} className="tn-card">
        <div><strong>{d.name}</strong>
          <small>{divisionEntryLabel(d, zh)} · {taken}/{d.max} {d.entry === 'team' ? t('teams', '队') : d.entry === 'pair' ? t('pairs', '组') : t('players', '人')}</small>
          <small>{fee > 0 ? `RM ${fee}${d.entry === 'pair' ? t(' / pair', ' / 组') : d.entry === 'team' ? t(' / team', ' / 队') : ''}` : t('Free', '免费')}{earlyBirdActive(d, now ?? 0) && <em className="tn-early"> {t('Early bird', '早鸟价')}</em>}</small>
          {d.clubOnly && <small className="tn-lock"><Lock size={12} />{t('Club members only', '仅限俱乐部成员')}</small>}</div>
        {mine ? <span className="tn-badge">{t('Entered', '已报名')}</span>
          : <Button variant="sport" size="sm" disabled={full || !canEnter || !!mineDivision} onClick={() => onRegister(d)}>{full ? t('Full', '已满') : t('Register now', '立即报名')}</Button>}
      </li>; })}</ul>
      {mineDivision && <p className="text-muted-foreground text-sm">{t('You can enter one division per tournament for now.', '目前每位选手每场赛事只能报名一个组别。')}</p>}
    </div>}

    {tab === 'participants' && <div className="tn-panel">{tour.divisions.map(d => { const list = entrants.filter(e => e.division === d.id); return <section key={d.id}>
      <h2><Users size={16} />{d.name} <small>{list.length}/{d.max}</small></h2>
      {list.length ? <ul className="tn-list">{list.map((e, i) => <li key={i}><strong>{e.label}</strong>{e.members.length > 1 && <span>{e.members.join(' · ')}</span>}</li>)}</ul> : <p className="text-muted-foreground text-sm">{t('No entries yet.', '暂无报名。')}</p>}
    </section>; })}</div>}

    {tab === 'draw' && <div className="tn-panel"><p className="tn-soon"><Trophy size={22} />{t('The draw and match schedule will be published here before the tournament starts. Winners appear here afterwards.', '签表与赛程将在比赛开始前公布，赛后这里会展示获奖名单。')}</p>
      <p className="text-muted-foreground text-sm">{t('Hosted by', '主办方')} <Link to={event.clubId ? '/communities/$id' : '/events/$id'} params={{ id: event.clubId ?? event.id }}>{event.host}</Link></p></div>}
  </div>;
}
