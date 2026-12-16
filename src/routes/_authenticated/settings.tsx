import { personAvatar, merchantAvatar } from '@/lib/default-avatar';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Check, ChevronLeft, ChevronRight, ClipboardList, Languages, LogOut, UserRound, UserRoundPen } from 'lucide-react';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { members } from '@/lib/members';

export const Route = createFileRoute('/_authenticated/settings')({
  head: () => ({ meta: [{ title: 'Settings | JustIn Sports' }, { name: 'description', content: 'Switch identity, language and sport preferences.' }] }),
  component: Settings,
});

function Settings() {
  const { user, account, actor, identity, switchIdentity, signOut, error } = useAccount();
  const { lang, setLang } = useLang();
  const navigate = useNavigate();
  const zh = lang === 'zh';
  const tx = (en: string, ch: string) => (zh ? ch : en);
  if (!user || !account) return <section className="site-container section"><p role="status">{error || tx('Loading…', '载入中…')}</p></section>;
  const options = [{ id: user.id, name: account.profile.name, avatar: account.avatar, role: tx('Personal account', '个人账户') }, ...account.identities.map(i => ({ id: i.id, name: i.name, avatar: members.find(m => m.id === i.id)?.avatar ?? '', role: tx('Managed identity', '管理身份') }))];
  const back = () => { if (window.history.length > 1) window.history.back(); else void navigate({ to: '/members/$id', params: { id: actor } }); };
  return <section className="site-container settings-page">
    <header><button type="button" aria-label={tx('Back', '返回')} onClick={back}><ChevronLeft size={24} /></button><h1>{tx('Settings', '设置')}</h1></header>
    {options.length > 1 && <div className="settings-group"><h2>{tx('Identity', '身份切换')}</h2><p>{tx('Posts, messages and profile follow the selected identity.', '发帖、消息和主页将跟随所选身份。')}</p>
      {options.map(o => <button type="button" key={o.id} aria-pressed={o.id === actor} onClick={() => void switchIdentity(o.id)}>
        <img src={o.avatar || (o.id === 'justin-sports' ? merchantAvatar() : personAvatar(o.id))} alt="" /><span><strong>{o.name}</strong><small>{o.role}</small></span>{o.id === actor && <Check className="text-primary" />}</button>)}
      {error && <p role="alert" className="text-destructive">{error}</p>}</div>}
    <div className="settings-group"><h2>{tx('Language', '语言')}</h2>
      {([['en', 'English'], ['zh', '中文']] as const).map(([id, name]) => <button type="button" key={id} aria-pressed={lang === id} onClick={() => setLang(id)}><Languages /><span><strong>{name}</strong></span>{lang === id && <Check className="text-primary" />}</button>)}</div>
    <div className="settings-group"><h2>{tx('Sports profile', '运动档案')}</h2>
      {!identity && <button type="button" onClick={() => window.dispatchEvent(new Event('justin-open-survey'))}><ClipboardList /><span><strong>{tx('Redo sport survey', '重做运动问卷')}</strong><small>{tx('Sports, levels and home city', '运动、水平与常驻城市')}</small></span><ChevronRight /></button>}
      <Link to="/my-profile"><UserRoundPen /><span><strong>{tx('Edit profile', '编辑资料')}</strong></span><ChevronRight /></Link></div>
    <div className="settings-group"><button type="button" className="is-danger" onClick={() => void signOut()}><LogOut /><span><strong>{tx('Sign out', '退出登录')}</strong></span></button></div>
  </section>;
}
