import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { LocationPicker } from '@/components/location-picker';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { sports, sportName } from '@/lib/catalog';
import { matchesLocation } from '@/lib/geo';
import { useArenaEvents } from '@/lib/phase-two';
import { saveSportSurvey, dismissSportSurvey } from '@/lib/account.functions';
import { needsSportSurvey, surveyLevels } from '@/lib/discovery';

type Level = typeof surveyLevels[number];
const isLevel = (v: unknown): v is Level => surveyLevels.some(l => l === v);

/** Four-step sport survey: shown once to every signed-in personal account that has not answered, and on demand from Settings. */
export function SportSurvey() {
  const { user, account, identity, refresh } = useAccount();
  const zh = useLang().lang === 'zh';
  const tx = (en: string, ch: string) => (zh ? ch : en);
  const navigate = useNavigate();
  const save = useServerFn(saveSportSurvey);
  const dismissForever = useServerFn(dismissSportSurvey);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { events } = useArenaEvents();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [levels, setLevels] = useState<Record<string, Level>>({});
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const skipKey = `justin-survey-skip-${user?.id ?? ''}`;

  function begin() {
    if (!account) return;
    const saved = account.preferences.skills;
    const source = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    setPicked(account.preferences.sports.filter(id => sports.some(s => s.id === id)));
    setLevels(Object.fromEntries(Object.entries(source).filter((e): e is [string, Level] => isLevel(e[1]))));
    setCity(account.profile.location ?? ''); setStep(1); setError(''); setOpen(true);
  }
  useEffect(() => {
    if (!account || open) return;
    if (needsSportSurvey({ signedIn: !!user, identity, answeredAt: account.preferences.sport_survey_at, skipped: sessionStorage.getItem(skipKey) === '1', dismissed: account.preferences.sport_survey_dismissed })) begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, identity, user]);
  useEffect(() => {
    const redo = () => begin();
    window.addEventListener('justin-open-survey', redo);
    return () => window.removeEventListener('justin-open-survey', redo);
  });
  const later = () => { sessionStorage.setItem(skipKey, '1'); setOpen(false); };
  async function neverRemind() {
    setBusy(true); setError('');
    try { await dismissForever(); sessionStorage.setItem(skipKey, '1'); await refresh(); setConfirmOpen(false); setOpen(false); }
    catch (e) { setError(e instanceof Error ? e.message : tx('Could not save. Please try again.', '保存失败，请重试。')); setConfirmOpen(false); }
    finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setError('');
    try {
      await save({ data: { sports: picked, skills: Object.fromEntries(picked.map(id => [id, levels[id] ?? 'beginner'])), location: city } });
      await refresh(); setStep(4);
    } catch (e) { setError(e instanceof Error ? e.message : tx('Could not save. Please try again.', '保存失败，请重试。')); }
    finally { setBusy(false); }
  }
  if (!account || identity) return null;
  const levelName: Record<Level, string> = { beginner: tx('Beginner', '初学'), intermediate: tx('Intermediate', '中级'), advanced: tx('Advanced', '进阶') };
  const forMe = events.filter(e => picked.includes(e.sport));
  const nearby = forMe.filter(e => city && matchesLocation(e.region, city));
  const picks = (nearby.length ? nearby : forMe).slice(0, 3);
  const titles = [tx('What do you play?', '你喜欢哪些运动？'), tx('Your level', '你的水平'), tx('Your home city', '常驻城市'), tx('You are all set', '准备出发')];
  return <><Dialog open={open} onOpenChange={next => { if (!next) { if (step < 4) later(); else setOpen(false); } }}>
    <DialogContent className="survey-sheet" aria-describedby="survey-note">
      <div className="survey-top"><div className="survey-progress" aria-label={tx(`Step ${step} of 4`, `第 ${step} 步，共 4 步`)}>{[1, 2, 3, 4].map(n => <i key={n} className={n <= step ? 'is-on' : ''} />)}</div>{step < 4 && <button type="button" onClick={later}>{tx('Later', '稍后填写')}</button>}{step < 4 && <button type="button" onClick={() => setConfirmOpen(true)}>{tx("Don't remind me", '不再提醒')}</button>}</div>
      <DialogTitle>{titles[step - 1]}</DialogTitle>
      <DialogDescription id="survey-note">{[tx('Pick every sport you enjoy.', '可多选，选出所有感兴趣的运动。'), tx('Tap a level for each sport.', '为每项运动轻点选择水平。'), tx('We use it to show what is near you.', '用于展示你附近的内容。'), tx('Here is a first look based on your answers.', '根据你的选择，先看看这些。')][step - 1]}</DialogDescription>
      {step === 1 && <div className="survey-sports">{sports.map(s => { const on = picked.includes(s.id); return <button type="button" key={s.id} aria-pressed={on} onClick={() => setPicked(p => on ? p.filter(x => x !== s.id) : [...p, s.id])}>{s.image && <img src={s.image} alt="" loading="lazy" />}<span>{zh ? s.zh || s.name : s.name}</span>{on && <b><Check size={15} /></b>}</button>; })}</div>}
      {step === 2 && <div className="survey-levels">{picked.map(id => <div key={id}><strong>{zh ? sports.find(s => s.id === id)?.zh || sportName(id) : sportName(id)}</strong><div>{surveyLevels.map(l => <button type="button" key={l} aria-pressed={(levels[id] ?? 'beginner') === l} onClick={() => setLevels(p => ({ ...p, [id]: l }))}>{levelName[l]}</button>)}</div></div>)}</div>}
      {step === 3 && <div className="survey-city"><LocationPicker value={city} onChange={setCity} zh={zh} citiesOnly allowAnywhere={false} label={tx('Home city', '常驻城市')} /></div>}
      {step === 4 && <ul className="search-rows">{picks.map(e => <li key={e.id}><div>{e.image ? <img src={e.image} alt="" /> : <span className="search-thumb" aria-hidden="true" />}<span><strong>{e.title}</strong><small>{sportName(e.sport)} · {e.region}</small><small>{e.date} · {e.place}</small></span></div></li>)}{!picks.length && <li><p>{tx('No events for your sports yet. Explore the community meanwhile.', '你的运动暂时没有活动，先去广场看看吧。')}</p></li>}</ul>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="survey-actions">
        {step > 1 && step < 4 && <Button variant="outline" disabled={busy} onClick={() => setStep(s => s - 1)}>{tx('Back', '上一步')}</Button>}
        {step < 3 && <Button variant="sport" disabled={!picked.length} onClick={() => setStep(s => s + 1)}>{tx('Next', '下一步')}</Button>}
        {step === 3 && <Button variant="sport" disabled={busy} onClick={() => void submit()}>{busy && <Loader2 className="animate-spin" />}{tx('Save', '保存')}</Button>}
        {step === 4 && <Button variant="sport" onClick={() => { setOpen(false); void navigate({ to: '/community' }); }}>{tx('Enter the community', '进入广场')}</Button>}
      </div>
    </DialogContent>
  </Dialog>
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <DialogContent role="alertdialog" aria-describedby="survey-skip-note">
        <DialogTitle>{tx('Skip the survey for good?', '确定永久跳过问卷？')}</DialogTitle>
        <DialogDescription id="survey-skip-note">{tx('Without your sports and level we cannot personalise sport recommendations, so you will see general content instead. You can still take the survey any time from Settings.', '跳过后我们无法根据你的运动和水平做个性化推荐，你将看到通用内容。之后仍可随时在「设置」里填写问卷。')}</DialogDescription>
        <div className="survey-actions"><Button variant="outline" disabled={busy} onClick={() => setConfirmOpen(false)}>{tx('Keep the survey', '返回')}</Button><Button variant="sport" disabled={busy} onClick={() => void neverRemind()}>{busy && <Loader2 className="animate-spin" />}{tx('Never remind me', '不再提醒')}</Button></div>
      </DialogContent>
    </Dialog></>;
}
