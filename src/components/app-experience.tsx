import { personAvatar, merchantAvatar } from '@/lib/default-avatar';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ChevronLeft, Share2, CalendarPlus, Home, ImagePlus, Clapperboard, Mail, Map, Monitor, PackagePlus, Plus, UserRound, Users, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CommunityComposer } from '@/components/community-composer';
import { ReelPublisher } from '@/components/reel-publisher';
import { HostEvent } from '@/components/host-event';
import { CreateClub } from '@/components/create-club';
import { AddProduct } from '@/components/add-product';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { useArenaEvents } from '@/lib/phase-two';
import { inboxUnreadCount } from '@/lib/inbox.functions';
import type { AppCreateAction } from '@/lib/app-navigation';
import { shouldOpenCommunity } from '@/lib/app-navigation';
import { members } from '@/lib/members';
import { sports, sportWordmarks } from '@/lib/catalog';

type AppExperienceValue = { appMode: boolean; mobileApp: boolean; toggleAppMode: () => void };
const AppExperienceContext = createContext<AppExperienceValue | null>(null);

export function useAppExperience() {
  const value = useContext(AppExperienceContext);
  if (!value) throw new Error('App experience provider is missing.');
  return value;
}

export function AppExperienceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const [mobileApp, setMobileApp] = useState(false);
  const [desktopApp, setDesktopApp] = useState(false);
  const [ready, setReady] = useState(false);
  const [splash, setSplash] = useState(true);
  const appMode = mobileApp || desktopApp;

  useEffect(() => {
    const query = window.matchMedia('(max-width: 700px)');
    const update = () => setMobileApp(query.matches || window.matchMedia('(display-mode: standalone)').matches);
    update();
    setDesktopApp(localStorage.getItem('justin-app-mode') === 'on');
    setReady(true);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (ready && shouldOpenCommunity(pathname, appMode)) void navigate({ to: '/community', replace: true });
  }, [appMode, navigate, pathname, ready]);

  useEffect(() => {
    if (!ready) return;
    if (!appMode) { setSplash(false); return; }
    setSplash(true);
  }, [appMode, ready]);

  function toggleAppMode() {
    const next = !desktopApp;
    setDesktopApp(next);
    localStorage.setItem('justin-app-mode', next ? 'on' : 'off');
  }

  // Soft keyboard: publish the visible viewport so a full-screen chat ends exactly above the keyboard and the latest message stays in view.
  useEffect(() => {
    const vv = window.visualViewport; if (!vv) return;
    const root = document.documentElement;
    const sync = () => {
      const open = window.innerHeight - vv.height - vv.offsetTop > 120;
      root.style.setProperty('--vvh', `${vv.height}px`); root.style.setProperty('--vv-top', `${vv.offsetTop}px`);
      if (open !== root.classList.contains('kb-open')) root.classList.toggle('kb-open', open);
      requestAnimationFrame(() => document.querySelectorAll('.inbox-messages, .club-chat-list').forEach(el => { if (open) el.scrollTop = el.scrollHeight; }));
    };
    sync(); vv.addEventListener('resize', sync); vv.addEventListener('scroll', sync);
    return () => { vv.removeEventListener('resize', sync); vv.removeEventListener('scroll', sync); };
  }, []);
  return <AppExperienceContext.Provider value={{ appMode, mobileApp, toggleAppMode }}>
    <div className={`app-shell${appMode ? ' is-app-mode' : ''}`}>
      {appMode && <SportAppBar />}
      {children}
      <CreateActionHub />
      {!/^\/(store|events|posts)\/[^/]+\/?$/.test(pathname) && <AppBottomNav />}
      {appMode && !mobileApp && <Button variant="outline" className="app-exit" onClick={toggleAppMode}><Monitor />Back to website</Button>}
      {splash && <div className={`app-splash${!ready ? ' is-boot' : ''}`} role="status" aria-label="JustIn Sports is loading" onAnimationEnd={event => { if (event.animationName === 'app-splash-exit') setSplash(false); }}><img src="/splash-screen.jpg" alt="" fetchPriority="high" /></div>}
    </div>
  </AppExperienceContext.Provider>;
}

/** App mode only: a fixed top bar on sport pages with back, the sport wordmark and share. */
function SportAppBar() {
  const path = useRouterState({ select: s => s.location.pathname });
  const navigate = useNavigate(); const zh = useLang().lang === 'zh'; const [note, setNote] = useState('');
  const seg = path.startsWith('/sports/') ? path.split('/')[2] : path.split('/')[1];
  const sport = sports.find(s => s.id === seg && sportWordmarks.includes(s.id));
  if (!sport) return null;
  const back = () => { if (window.history.length > 1) window.history.back(); else void navigate({ to: '/sports' }); };
  async function share() {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: `JustIn ${sport?.name}`, url }); else { await navigator.clipboard.writeText(url); setNote(zh ? '链接已复制' : 'Link copied'); window.setTimeout(() => setNote(''), 2000); } }
    catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setNote(zh ? '无法分享' : 'Could not share'); }
  }
  return <div className="sport-app-bar">
    <button type="button" aria-label={zh ? '返回' : 'Back'} onClick={back}><ChevronLeft size={24} /></button>
    <img src={`/wordmarks/${sport.id}.jpg`} alt={`JustIn ${sport.name}`} width={268} height={150} />
    <button type="button" aria-label={zh ? '分享' : 'Share'} onClick={() => void share()}><Share2 size={20} /></button>
    {note && <small role="status">{note}</small>}
  </div>;
}

function CreateActionHub() {
  const [action, setAction] = useState<AppCreateAction | 'hub' | null>(null);
  const { requireAccount } = useAccount();
  const { addDraft } = useArenaEvents();
  const { lang } = useLang();
  const zh = lang === 'zh';
  const close = () => setAction(null);
  useEffect(() => {
    const open = () => setAction('hub');
    window.addEventListener('justin-open-create', open);
    return () => window.removeEventListener('justin-open-create', open);
  }, []);
  // Let the hub finish closing before the next sheet or dialog opens: two Radix layers swapping at once can leave the page locked or the new one half drawn on phones.
  const choose = (next: AppCreateAction) => { close(); window.setTimeout(() => { if (requireAccount()) setAction(next); }, 260); };
  const actions = [
    { id: 'post' as const, label: zh ? '发布动态' : 'Create post', detail: zh ? '照片、视频与音乐' : 'Photos, video and music', Icon: ImagePlus },
    { id: 'reel' as const, label: zh ? '发布 Reels' : 'Publish a Reel', detail: zh ? '短视频：裁切、封面、音乐' : 'Trim, cover and music', Icon: Clapperboard },
    { id: 'event' as const, label: zh ? '主办活动' : 'Host an event', detail: zh ? '聚会、活动或赛事' : 'A session, activity or tournament', Icon: CalendarPlus },
    { id: 'club' as const, label: zh ? '创建社团' : 'Create a club', detail: zh ? '建立你的运动社群' : 'Start your sports community', Icon: Users },
    { id: 'product' as const, label: zh ? '上架商品' : 'List a product', detail: zh ? '分享到商城与个人主页' : 'Add it to the Store and your profile', Icon: PackagePlus },
  ];
  return <>
    <Dialog open={action === 'hub'} onOpenChange={open => { if (!open) close(); }}>
      <DialogContent className="create-hub-sheet" aria-describedby="create-hub-description">
        <DialogTitle>{zh ? '此刻，想分享什么？' : 'What will you create?'}</DialogTitle>
        <DialogDescription id="create-hub-description">{zh ? '一个入口，连接你的整个运动生活。' : 'One place for your whole sports life.'}</DialogDescription>
        <div className="create-hub-grid">{actions.map(({ id, label, detail, Icon }) => <button type="button" key={id} onClick={() => choose(id)}><span className="create-hub-icon"><Icon /></span><span><strong>{label}</strong><small>{detail}</small></span></button>)}</div>
      </DialogContent>
    </Dialog>
    {action === 'post' && <CommunityComposer open onOpenChange={open => { if (!open) close(); }} hideTrigger />}
    {action === 'reel' && <ReelPublisher open onOpenChange={open => { if (!open) close(); }} />}
    {action === 'event' && <HostEvent open onOpenChange={open => { if (!open) close(); }} hideTrigger onSave={addDraft} />}
    {action === 'club' && <CreateClub open onOpenChange={open => { if (!open) close(); }} hideTrigger />}
    {action === 'product' && <AddProduct open onOpenChange={open => { if (!open) close(); }} hideTrigger />}
  </>;
}

function AppBottomNav() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { user, actor, account } = useAccount();
  const { lang } = useLang();
  const zh = lang === 'zh';
  const unread = useServerFn(inboxUnreadCount);
  const unreadQuery = useQuery({ queryKey: ['inbox-unread', user?.id, actor], queryFn: () => unread({ data: { identity: actor } }), enabled: !!user && !!actor, refetchInterval: 20000 });
  const profileActive = pathname === '/my-profile' || (!!actor && pathname === `/members/${actor}`);
  const profileAvatar = members.find(member => member.id === actor)?.avatar || account?.avatar;
  return <nav className="app-bottom-nav" aria-label={zh ? 'App 主导航' : 'App navigation'}>
    <Link to="/community" className={pathname.startsWith('/community') ? 'is-active' : ''} aria-current={pathname.startsWith('/community') ? 'page' : undefined}><Home /><span>{zh ? '首页' : 'Home'}</span></Link>
    <Link to="/arena" search={{ tab: 'activity' }} className={pathname === '/arena' ? 'is-active' : ''} aria-current={pathname === '/arena' ? 'page' : undefined}><Map /><span>Arena</span></Link>
    <CreateButton />
    {user ? <Link to="/inbox" search={{ tab: 'messages', thread: undefined }} className={pathname === '/inbox' ? 'is-active' : ''} aria-current={pathname === '/inbox' ? 'page' : undefined}><span className="app-inbox-icon"><Mail />{!!unreadQuery.data && <b>{unreadQuery.data > 99 ? '99+' : unreadQuery.data}</b>}</span><span>{zh ? '消息' : 'Inbox'}</span></Link>
      : <Link to="/auth" search={{ mode: 'signin', redirect: '/inbox' }}><Mail /><span>{zh ? '消息' : 'Inbox'}</span></Link>}
    {user && actor ? <MeTab actor={actor} active={profileActive} avatar={profileAvatar} zh={zh} />
      : <Link to="/auth" search={{ mode: 'signin', redirect: '/my-profile' }}><UserRound /><span>{zh ? '我的' : 'Me'}</span></Link>}
  </nav>;
}

function CreateButton() {
  const { lang } = useLang();
  return <button type="button" className="app-create-button" aria-label={lang === 'zh' ? '打开发布中心' : 'Open create actions'} onClick={() => window.dispatchEvent(new Event('justin-open-create'))}><span><Plus /></span><small>{lang === 'zh' ? '发布' : 'Create'}</small></button>;
}

function MeTab({ actor, active, avatar, zh }: { actor: string; active: boolean; avatar?: string | undefined; zh: boolean }) {
  const { user, account, switchIdentity } = useAccount();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const start = (e: React.PointerEvent) => { origin.current = { x: e.clientX, y: e.clientY }; longPressed.current = false; timer.current = setTimeout(() => { longPressed.current = true; navigator.vibrate?.(15); setOpen(true); }, 500); };
  const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  // Phones fire pointercancel / pointerleave as soon as the finger twitches, which used to drop the long-press; only a real drag (> 12px) cancels it now, and the browser's own long-press (contextmenu) opens the switcher too.
  const origin = useRef<{ x: number; y: number } | null>(null);
  const moved = (e: React.PointerEvent) => { const o = origin.current; if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > 12) cancel(); };
  const options = user && account ? [{ id: user.id, name: account.profile.name, avatar: account.avatar, role: zh ? '个人账户' : 'Personal' }, ...account.identities.map(i => ({ id: i.id, name: i.name, avatar: members.find(m => m.id === i.id)?.avatar, role: zh ? '管理身份' : 'Managed' }))] : [];
  const pick = async (id: string) => { setOpen(false); if (id !== actor) await switchIdentity(id); void navigate({ to: '/members/$id', params: { id } }); };
  return <>
    <Link to="/members/$id" params={{ id: actor }} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined} aria-label={zh ? '我的（长按切换身份）' : 'Me (long-press to switch identity)'}
      onPointerDown={start} onPointerUp={cancel} onPointerMove={moved} onContextMenu={e => { e.preventDefault(); cancel(); longPressed.current = true; setOpen(true); }}
      onClick={e => { if (longPressed.current) { e.preventDefault(); longPressed.current = false; } }}
      style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}>
      <img className="app-profile-avatar" src={avatar || personAvatar(actor)} alt="" draggable={false} /><span>{zh ? '我的' : 'Me'}</span>
    </Link>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="create-hub-sheet">
        <DialogTitle>{zh ? '切换身份' : 'Switch identity'}</DialogTitle>
        <DialogDescription>{zh ? '发帖、消息和主页将跟随所选身份。' : 'Posts, messages and profile follow the selected identity.'}</DialogDescription>
        <div className="grid gap-2">{options.map(o => <button type="button" key={o.id} onClick={() => void pick(o.id)} className="flex items-center gap-3 rounded-lg border border-border p-3 text-left">
          <img src={o.avatar || (o.id === 'justin-sports' ? merchantAvatar() : personAvatar(o.id))} alt="" className="h-10 w-10 rounded-full object-cover" />
          <span className="flex-1"><strong className="block">{o.name}</strong><small className="text-muted-foreground">{o.role}</small></span>
          {o.id === actor && <Check className="text-primary" />}
        </button>)}</div>
      </DialogContent>
    </Dialog>
  </>;
}
