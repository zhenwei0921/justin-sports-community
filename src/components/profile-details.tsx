import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, Clock, Globe, Instagram, Loader2, MapPin, Pencil, Plus, Trash2, Trophy, Users, Wand2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useCommunityText } from '@/lib/community';
import { sports, sportName } from '@/lib/catalog';
import { getProfileDetails, saveProfileDetails } from '@/lib/profile-details.functions';
import { emptyDetails, isSectionShown, sectionsFor, skillLevels, storyTemplates, type DetailKind, type DetailSection, type ProfileDetails } from '@/lib/profile-details';

const sectionTitles: Record<DetailSection, string> = {
  story: 'Story', experience: 'Experience', achievements: 'Achievements', gear: 'Gear', location: 'Location & hours',
  facilities: 'Facilities', layout: 'Venue layout', schedule: 'Class schedule', prices: 'Price list', coaches: 'Coaching team', players: 'Star players', website: 'Website & social',
};
const levelNames: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', professional: 'Professional / Coach' };

export function ProfileDetailsPanel({ id, kind, own, fallback }: { id: string; kind: DetailKind; own: boolean; fallback?: ProfileDetails }) {
  const t = useCommunityText();
  const load = useServerFn(getProfileDetails);
  const query = useQuery({ queryKey: ['profile-details', id, kind], queryFn: () => load({ data: { id, kind } }) });
  const [editing, setEditing] = useState(false);
  if (query.isPending) return <p role="status" className="text-muted-foreground">{t('Loading…')}</p>;
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>;
  const details = query.data.details ?? fallback;
  if (editing) return <DetailsEditor id={id} kind={kind} initial={details ?? emptyDetails(kind)} onDone={() => setEditing(false)} />;
  return <section className="details-panel" aria-label={t('Sports profile')}>
    <div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{t(kind === 'venue' ? 'Venue profile' : 'Sports profile')}</h2>{own && <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil />{t(details ? 'Edit details' : 'Set up details')}</Button>}</div>
    {details ? <DetailsView details={details} kind={kind} /> : <p className="text-muted-foreground">{t(own ? 'Fill in your sports profile so others know what you play and where.' : 'No details added yet.')}</p>}
  </section>;
}

function DetailsView({ details: d, kind }: { details: ProfileDetails; kind: DetailKind }) {
  const t = useCommunityText();
  const show = (s: DetailSection) => isSectionShown(d, s);
  const hasTags = d.sports.length || d.level || d.venues.length || d.availability;
  return <div className="grid gap-4">
    {hasTags ? <div className="details-tags">
      {d.sports.length > 0 && <div><span className="details-key">{t('Sports')}</span><div className="details-chips">{d.sports.map(s => <span key={s} className="details-chip">{t(sportName(s))}{d.skills[s] && ` · ${t(levelNames[d.skills[s] ?? ''] ?? '')}`}</span>)}</div></div>}
      
      {d.venues.length > 0 && <div><span className="details-key">{t(kind === 'venue' ? 'Venues' : 'Home courts')}</span><div className="details-chips">{d.venues.map(v => <span key={v} className="details-chip"><MapPin size={13} />{v}</span>)}</div></div>}
      {d.availability && <div><span className="details-key">{t('Usually active')}</span><span className="details-chip"><Clock size={13} />{d.availability}</span></div>}
    </div> : null}
    {show('story') && d.story && <Block title="Story"><p className="whitespace-pre-line">{d.story}</p></Block>}
    {show('experience') && d.experience.length > 0 && <Block title="Experience"><ul className="details-list">{d.experience.map((e, i) => <li key={i}><strong>{e.title}</strong>{e.org && <span>{e.org}</span>}{e.years && <em>{e.years}</em>}</li>)}</ul></Block>}
    {show('achievements') && d.achievements.length > 0 && <Block title="Achievements"><ul className="details-list">{d.achievements.map((a, i) => <li key={i}><Trophy size={15} /><strong>{a.title}</strong>{a.year && <em>{a.year}</em>}</li>)}</ul></Block>}
    {show('gear') && d.gear.length > 0 && <Block title="Gear"><div className="details-chips">{d.gear.map(g => <span key={g} className="details-chip">{g}</span>)}</div></Block>}
    {show('location') && (d.address || d.hours.length > 0) && <Block title="Location & hours">{d.address && <p className="flex gap-2"><MapPin size={16} className="shrink-0 mt-1" />{d.address}</p>}{d.hours.length > 0 && <ul className="details-list">{d.hours.map((h, i) => <li key={i}><strong>{h.day}</strong><span>{h.time}</span></li>)}</ul>}</Block>}
    {show('facilities') && d.facilities.length > 0 && <Block title="Facilities"><div className="details-chips">{d.facilities.map(f => <span key={f} className="details-chip">{f}</span>)}</div></Block>}
    {show('layout') && d.layout && <Block title="Venue layout"><p className="whitespace-pre-line">{d.layout}</p></Block>}
    {show('schedule') && d.schedule.length > 0 && <Block title="Class schedule"><ul className="details-list">{d.schedule.map((s, i) => <li key={i}><strong>{s.name}</strong><span>{s.time}</span>{s.level && <em>{s.level}</em>}</li>)}</ul></Block>}
    {show('prices') && d.prices.length > 0 && <Block title="Price list"><ul className="details-list details-prices">{d.prices.map((p, i) => <li key={i}><strong>{p.item}</strong><span>{p.price}</span></li>)}</ul></Block>}
    {show('coaches') && d.coaches.length > 0 && <Block title="Coaching team"><ul className="details-list">{d.coaches.map((c, i) => <li key={i}><Users size={15} /><strong>{c.name}</strong><span>{c.role}</span></li>)}</ul></Block>}
    {show('players') && d.players.length > 0 && <Block title="Star players"><ul className="details-list">{d.players.map((p, i) => <li key={i}><Trophy size={15} /><strong>{p.name}</strong><span>{p.note}</span></li>)}</ul></Block>}
    {show('website') && (d.website || d.instagram) && <Block title="Website & social"><div className="flex flex-wrap gap-3">{d.website && <Button variant="outline" size="sm" asChild><a href={d.website} target="_blank" rel="noopener noreferrer"><Globe />{t('Website')}</a></Button>}{d.instagram && <span className="details-chip"><Instagram size={13} />{d.instagram}</span>}</div></Block>}
  </div>;
}
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useCommunityText();
  return <article className="details-block"><h3>{t(title)}</h3>{children}</article>;
}

type Row = Record<string, string>;
function RowsEditor<T extends Row>({ rows, fields, max, onChange, label }: { rows: T[]; fields: { key: keyof T & string; label: string }[]; max: number; onChange: (rows: T[]) => void; label: string }) {
  const t = useCommunityText();
  const blank = Object.fromEntries(fields.map(f => [f.key, ''])) as T;
  return <div className="grid gap-2">
    {rows.map((row, i) => <div key={i} className="details-row">{fields.map(f => <Input key={f.key} aria-label={`${t(label)} ${i + 1} ${t(f.label)}`} placeholder={t(f.label)} value={row[f.key] ?? ''} maxLength={120} onChange={e => onChange(rows.map((r, j) => j === i ? { ...r, [f.key]: e.target.value } : r))} />)}<Button variant="ghost" size="icon" aria-label={t('Remove')} onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 /></Button></div>)}
    {rows.length < max && <Button variant="outline" size="sm" className="justify-self-start" onClick={() => onChange([...rows, { ...blank }])}><Plus />{t('Add row')}</Button>}
  </div>;
}
function TagsEditor({ values, max, onChange, label, placeholder }: { values: string[]; max: number; onChange: (v: string[]) => void; label: string; placeholder: string }) {
  const t = useCommunityText(); const [draft, setDraft] = useState('');
  const add = () => { const v = draft.trim(); if (v && !values.includes(v) && values.length < max) onChange([...values, v]); setDraft(''); };
  return <div className="grid gap-2"><div className="details-chips">{values.map(v => <span key={v} className="details-chip">{v}<button type="button" aria-label={`${t('Remove')} ${v}`} onClick={() => onChange(values.filter(x => x !== v))}><X size={12} /></button></span>)}</div>
    {values.length < max && <div className="flex gap-2"><Input aria-label={t(label)} placeholder={t(placeholder)} value={draft} maxLength={80} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><Button variant="outline" onClick={add}><Plus />{t('Add')}</Button></div>}</div>;
}

function DetailsEditor({ id, kind, initial, onDone }: { id: string; kind: DetailKind; initial: ProfileDetails; onDone: () => void }) {
  const t = useCommunityText();
  const [d, setD] = useState<ProfileDetails>(initial);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const save = useServerFn(saveProfileDetails); const client = useQueryClient();
  const set = <K extends keyof ProfileDetails>(key: K, value: ProfileDetails[K]) => setD(prev => ({ ...prev, [key]: value }));
  const toggle = (s: DetailSection, on: boolean) => set('visible', on ? [...d.visible.filter(v => v !== s), s] : d.visible.filter(v => v !== s));
  async function submit() {
    setBusy(true); setError('');
    try { await save({ data: { id, kind, details: d } }); await Promise.all([client.invalidateQueries({ queryKey: ['profile-details', id] }), client.invalidateQueries({ queryKey: ['account'] }), client.invalidateQueries({ queryKey: ['activity-recommendations'] })]); onDone(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); } finally { setBusy(false); }
  }
  const section = (s: DetailSection, body: React.ReactNode) => <fieldset key={s} className="details-block"><div className="flex flex-wrap items-center justify-between gap-3"><legend className="font-bold">{t(sectionTitles[s])}</legend><Label className="flex items-center gap-2 text-sm"><Switch checked={d.visible.includes(s)} onCheckedChange={on => toggle(s, on)} aria-label={`${t('Show on profile')}: ${t(sectionTitles[s])}`} />{t('Show on profile')}</Label></div>{body}</fieldset>;
  const bodies: Record<DetailSection, React.ReactNode> = {
    story: <div className="grid gap-2"><div className="flex flex-wrap gap-2">{storyTemplates[kind].map(tpl => <Button key={tpl.id} variant="ghost" size="sm" onClick={() => set('story', d.story.trim() ? `${d.story}\n\n${tpl.text}` : tpl.text)}><Wand2 />{t(tpl.label)}</Button>)}</div><Textarea aria-label={t('Story')} rows={7} maxLength={4000} value={d.story} onChange={e => set('story', e.target.value)} placeholder={t('Tell your story, background and experience…')} /></div>,
    experience: <RowsEditor label="Experience" rows={d.experience} max={12} fields={[{ key: 'title', label: 'Role or team' }, { key: 'org', label: 'Club / organisation' }, { key: 'years', label: 'Years' }]} onChange={v => set('experience', v)} />,
    achievements: <RowsEditor label="Achievements" rows={d.achievements} max={15} fields={[{ key: 'title', label: 'Achievement' }, { key: 'year', label: 'Year' }]} onChange={v => set('achievements', v)} />,
    gear: <TagsEditor label="Gear" placeholder="e.g. Yonex Astrox 88D" values={d.gear} max={12} onChange={v => set('gear', v)} />,
    location: <div className="grid gap-2"><Input aria-label={t('Address')} placeholder={t('Address')} maxLength={240} value={d.address} onChange={e => set('address', e.target.value)} /><RowsEditor label="Opening hours" rows={d.hours} max={10} fields={[{ key: 'day', label: 'Days' }, { key: 'time', label: 'Hours' }]} onChange={v => set('hours', v)} /></div>,
    facilities: <TagsEditor label="Facilities" placeholder="e.g. 8 courts, Parking, Showers" values={d.facilities} max={24} onChange={v => set('facilities', v)} />,
    layout: <Textarea aria-label={t('Venue layout')} rows={4} maxLength={800} value={d.layout} onChange={e => set('layout', e.target.value)} placeholder={t('Describe the floor plan. Add layout and venue photos in the album below.')} />,
    schedule: <RowsEditor label="Class schedule" rows={d.schedule} max={24} fields={[{ key: 'name', label: 'Class' }, { key: 'time', label: 'Day & time' }, { key: 'level', label: 'Level / ages' }]} onChange={v => set('schedule', v)} />,
    prices: <RowsEditor label="Price list" rows={d.prices} max={24} fields={[{ key: 'item', label: 'Item' }, { key: 'price', label: 'Price' }]} onChange={v => set('prices', v)} />,
    coaches: <RowsEditor label="Coaching team" rows={d.coaches} max={16} fields={[{ key: 'name', label: 'Name' }, { key: 'role', label: 'Title & experience' }]} onChange={v => set('coaches', v)} />,
    players: <RowsEditor label="Star players" rows={d.players} max={16} fields={[{ key: 'name', label: 'Name' }, { key: 'note', label: 'Highlight' }]} onChange={v => set('players', v)} />,
    website: <div className="grid gap-2 sm:grid-cols-2"><Input aria-label={t('Website')} placeholder="https://" maxLength={200} value={d.website} onChange={e => set('website', e.target.value)} /><Input aria-label="Instagram" placeholder="@instagram" maxLength={80} value={d.instagram} onChange={e => set('instagram', e.target.value)} /></div>,
  };
  return <section className="details-panel" aria-label={t('Edit details')}>
    <h2 className="text-xl font-bold">{t('Edit details')}</h2>
    <fieldset className="details-block"><legend className="font-bold">{t('Sport tags')}</legend>
      <div className="details-chips" role="group" aria-label={t('Sports')}>{sports.map(s => { const on = d.sports.includes(s.id); return <Button key={s.id} size="sm" variant={on ? 'sport' : 'outline'} aria-pressed={on} disabled={!on && d.sports.length >= 12} onClick={() => set('sports', on ? d.sports.filter(x => x !== s.id) : [...d.sports, s.id])}>{t(s.name)}</Button>; })}</div>
      <div className="grid gap-3 sm:grid-cols-2">{d.sports.map(s => <Label key={s} className="grid gap-2">{t(sportName(s))}<select className="h-11 rounded-md border border-input bg-background px-3" aria-label={`${sportName(s)} level`} value={d.skills[s] ?? 'beginner'} onChange={e => { const level = e.target.value; if (level === 'beginner' || level === 'intermediate' || level === 'advanced' || level === 'professional') set('skills', { ...d.skills, [s]: level }); }}>{skillLevels.filter(Boolean).map(l => <option key={l} value={l}>{t(levelNames[l] ?? l)}</option>)}</select></Label>)}</div>
      <TagsEditor label={kind === 'venue' ? 'Venues' : 'Home courts'} placeholder="e.g. PJ Badminton Hall" values={d.venues} max={8} onChange={v => set('venues', v)} />
      <Input aria-label={t('Usually active')} placeholder={t('Usually active, e.g. Weekend mornings')} maxLength={500} value={d.availability} onChange={e => set('availability', e.target.value)} />
    </fieldset>
    {sectionsFor(kind).map(s => section(s, bodies[s]))}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3"><Button variant="sport" disabled={busy} onClick={() => void submit()}>{busy ? <Loader2 className="animate-spin" /> : <Check />}{t('Save details')}</Button><Button variant="ghost" disabled={busy} onClick={onDone}>{t('Cancel')}</Button></div>
  </section>;
}
