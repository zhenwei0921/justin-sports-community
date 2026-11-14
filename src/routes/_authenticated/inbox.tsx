import { MyCommunities } from '@/components/my-communities';
import { loadEnquiries } from '@/lib/lin-yu-ai.functions';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Bell, CheckCheck, Loader2, Mail, MessageCircle, Send, UserRound, ArrowLeft, Plus } from 'lucide-react';
import { z } from 'zod';
import { PersonLink, PersonAvatar } from '@/components/person-link';
import { findMerchant } from '@/lib/catalog';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { LinYuChatPanel } from '@/components/lin-yu-chat';
import { incomingUnreadIds } from '@/lib/inbox';
import { loadInbox, loadMessages, markChatRead, markNotificationRead, markNotificationsRead, openChat, sendMessage } from '@/lib/inbox.functions';

const searchSchema = z.object({thread:z.string().uuid().optional().catch(undefined),tab:z.enum(['messages','notifications','ai','community','enquiries']).default('messages').catch('messages')});
export const Route = createFileRoute('/_authenticated/inbox')({
  validateSearch:searchSchema,
  head:()=>({meta:[{title:'Inbox & Notifications | JustIn Sports'},{name:'description',content:'Your private JustIn Sports member conversations and community notifications.'},{property:'og:title',content:'Inbox & Notifications | JustIn Sports'},{property:'og:description',content:'Member conversations and sports community updates.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component:InboxPage,
});

function noticeText(kind:string,target:string,txt:(en:string,zh:string)=>string){
  const club=findMerchant(target)?.name ?? txt('your club','你的社团');
  if(kind==='like')return txt('liked your post.','赞了你的贴文。');
  if(kind==='comment')return txt('commented on your post.','评论了你的贴文。');
  if(kind==='post')return txt('shared a new post.','发布了新贴文。');
  if(kind==='forum')return txt(`posted in the ${club} forum.`,`在 ${club} 论坛发布了帖子。`);
  if(kind==='join')return txt(`joined ${club}.`,`加入了 ${club}。`);
  if(kind==='join_request')return txt(`asked to join ${club}.`,`申请加入 ${club}。`);
  return txt('followed you.','关注了你。');
}
function InboxPage() {
  const {user,identity,account} = useAccount();
  const key = identity || user?.id || '';
  return <InboxView key={key} identity={key} name={account?.identities.find(i=>i.id===key)?.name ?? account?.profile.name ?? ''} />;
}
function InboxView({identity,name}:{identity:string;name:string}) {
  const { lang } = useLang(); const zh=lang==='zh'; const txt=(en:string,ch:string)=>zh?ch:en;
  const {account}=useAccount();const {thread,tab}=Route.useSearch(); const navigate=useNavigate();const cache=useQueryClient();
  const getInbox=useServerFn(loadInbox);const getMessages=useServerFn(loadMessages);const send=useServerFn(sendMessage);const read=useServerFn(markChatRead);const clear=useServerFn(markNotificationsRead);const start=useServerFn(openChat);const readNotice=useServerFn(markNotificationRead);
  const [text,setText]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [recipient,setRecipient]=useState('');const [newChat,setNewChat]=useState(false);
  const bottom=useRef<HTMLDivElement>(null);
  const inbox=useQuery({queryKey:['inbox',identity],queryFn:()=>getInbox({data:{identity}}),enabled:!!identity,refetchInterval:10000});
  const selected=inbox.data?.chats.find(c=>c.id===thread);
  const messages=useQuery({queryKey:['chat',identity,thread],queryFn:()=>getMessages({data:{identity,threadId:thread ?? ''}}),enabled:!!identity&&!!thread&&tab==='messages',refetchInterval:5000});
  async function refresh(){await Promise.all([cache.invalidateQueries({queryKey:['inbox']}),cache.invalidateQueries({queryKey:['inbox-unread']}),cache.invalidateQueries({queryKey:['chat']})]);}
  const unread=incomingUnreadIds(messages.data ?? [],identity).join(',');
  useEffect(()=>{
    if (!thread || !unread || tab!=='messages' || document.visibilityState!=='visible') return;
    let active=true;
    void read({data:{identity,threadId:thread,messageIds:unread.split(',')}}).then(()=>{if(active){void cache.invalidateQueries({queryKey:['chat',identity,thread]});void cache.invalidateQueries({queryKey:['inbox']});void cache.invalidateQueries({queryKey:['inbox-unread']});}}).catch(()=>{if(active)setError(txt('Read status could not be updated.','无法更新已读状态。'));});
    return ()=>{active=false;};
  },[thread,identity,unread,tab,read,cache]);
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[messages.data?.length]);
  async function submit(e:FormEvent){e.preventDefault();if(!thread||busy||!text.trim())return;setBusy(true);setError('');try{await send({data:{identity,threadId:thread,text}});setText('');await refresh();}catch(e){setError(e instanceof Error?e.message:'Message not sent.');}finally{setBusy(false);}}
  async function openNotification(notification:NonNullable<typeof inbox.data>['notifications'][number]){setError('');try{await readNotice({data:{identity,notificationId:notification.id}});await refresh();if(notification.kind==='follow')await navigate({to:'/members/$id',params:{id:notification.actor_key}});else if(notification.kind==='forum'||notification.kind==='join'||notification.kind==='join_request')await navigate({to:'/communities/$id',params:{id:notification.target_id}});else await navigate({to:'/community',search:{post:notification.target_id}});}catch(e){setError(e instanceof Error?e.message:'Notification unavailable.');}}
  async function create(e:FormEvent){e.preventDefault();if(busy||!recipient.trim())return;setBusy(true);setError('');try{const id=recipient.trim().replace(/^.*\/members\//,'').split(/[?#/]/)[0];const result=await start({data:{identity,recipient:id}});await refresh();setNewChat(false);setRecipient('');await navigate({to:'/inbox',search:{thread:result.id,tab:'messages'}});}catch(e){setError(e instanceof Error?e.message:'Chat unavailable.');}finally{setBusy(false);}}
  return <section className="site-container section inbox-page">
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6"><div><p className="section-label mb-2">{name}</p><h1 className="section-heading">{txt('INBOX.','收件箱。')}</h1></div><div className="flex gap-2"><Button variant={tab==='messages'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'messages',thread}})}><Mail size={18}/>{txt('Messages','消息')}</Button><Button variant={tab==='notifications'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'notifications',thread:undefined}})}><Bell size={18}/>{txt('Notifications','通知')}{!!inbox.data?.notifications.filter(n=>!n.read_at).length && <span>{inbox.data.notifications.filter(n=>!n.read_at).length}</span>}</Button></div></div>
    <div className="mb-4"><Button variant={tab==='ai'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'ai',thread:undefined}})}>Lin Yu AI · 林雨</Button><Button className="ml-2" variant={tab==='community'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'community',thread:undefined}})}>{txt('My Community','我的社群')}</Button>{account?.identities.some(i=>i.id==='justin-sports')&&<Button className="ml-2" variant={tab==='enquiries'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'enquiries',thread:undefined}})}>{txt('Enquiries','咨询')}</Button>}</div>
    {(error||inbox.error||messages.error)&&<p role="alert" className="text-destructive mb-4">{error||inbox.error?.message||messages.error?.message}</p>}
    {tab==='enquiries'?<Enquiries identity={identity} zh={zh} />:tab==='community'?<MyCommunities />:tab==='ai'?<div className="flex h-[min(760px,calc(100dvh-290px))] min-h-96 flex-col border border-border"><LinYuChatPanel /></div>:
    inbox.isPending?<Loader2 aria-label="Loading Inbox" className="animate-spin"/>:tab==='notifications'?<div className="max-w-3xl">
      <div className="flex justify-end mb-4"><Button variant="outline" disabled={busy||!inbox.data?.notifications.some(n=>!n.read_at)} onClick={async()=>{setBusy(true);setError('');try{await clear({data:{identity}});await refresh();}catch(e){setError(e instanceof Error?e.message:'Please try again.');}finally{setBusy(false);}}}><CheckCheck size={18}/>{txt('Mark all read','全部已读')}</Button></div>
      {!inbox.data?.notifications.length&&<p className="text-muted-foreground py-8">{txt('No notifications yet.','暂时没有通知。')}</p>}
      {inbox.data?.notifications.map(n=><div key={n.id} className={`flex items-start gap-3 border-b border-border py-5 ${!n.read_at?'bg-muted':''}`}><PersonLink id={n.actor_key} name={n.actorName} avatar={n.actorAvatar} size={40} hideName /><div className="min-w-0 flex-1"><p className="break-words"><PersonLink id={n.actor_key} name={n.actorName} hideAvatar /> {noticeText(n.kind,n.target_id,txt)}</p><time className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString(zh?'zh-CN':'en-MY')}</time></div><Button variant="ghost" onClick={()=>void openNotification(n)}>{txt('View','查看')}</Button></div>)}
    </div>:<div className={`inbox-layout ${thread?'has-thread':''}`}>
      <aside className="inbox-sidebar"><div className="flex items-center justify-between p-4 border-b border-border"><h2 className="font-semibold">{txt('Conversations','会话')}</h2><Button variant="ghost" size="icon" aria-label={txt('New message','新消息')} onClick={()=>setNewChat(v=>!v)}><Plus size={18}/></Button></div>
        {newChat&&<form className="p-4 space-y-3" onSubmit={create}><label className="text-sm">{txt('Member profile link or ID','会员主页链接或 ID')}<Input className="mt-2" value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="justin-sports" required/></label><Button variant="sport" type="submit" disabled={busy}>{txt('Start chat','开始聊天')}</Button></form>}
        {inbox.isSuccess&&!inbox.data.chats.length&&<p className="p-5 text-sm text-muted-foreground">{txt('No conversations yet.','暂时没有会话。')}</p>}
        {inbox.data?.chats.map(c=><Button key={c.id} variant="ghost" className={`inbox-chat-item ${c.id===thread?'bg-muted':''}`} onClick={()=>{setError('');setText('');void navigate({to:'/inbox',search:{thread:c.id,tab:'messages'}});}}><PersonAvatar name={c.name} avatar={c.avatar} size={36}/><span className="min-w-0 flex-1 text-left"><span className="block truncate font-semibold">{c.name}</span><span className="block truncate text-xs text-muted-foreground">{c.preview||txt('Start a conversation','开始会话')}</span></span>{c.unread>0&&<span className="rounded-full bg-primary text-primary-foreground px-2 text-xs">{c.unread}</span>}</Button>)}
      </aside>
      <div className="inbox-conversation">{thread&&inbox.isSuccess&&!selected?<div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><p>{txt('Conversation unavailable.','此会话无法访问。')}</p><Button variant="outline" onClick={()=>void navigate({to:'/inbox',search:{tab:'messages',thread:undefined}})}>{txt('Back to conversations','返回会话')}</Button></div>:!thread?<div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><MessageCircle size={40}/><p>{txt('Your conversations','你的会话')}</p><Button variant="sportOutline" onClick={()=>{setRecipient('justin-sports');setNewChat(true);}}>{txt('Message JustIn Sports','联系 JustIn Sports')}</Button></div>:<>
        <div className="flex items-center gap-3 p-4 border-b border-border"><Button variant="ghost" size="icon" className="md:hidden" aria-label={txt('Back to conversations','返回会话')} onClick={()=>void navigate({to:'/inbox',search:{thread:undefined,tab:'messages'}})}><ArrowLeft size={18}/></Button>{selected?<PersonLink id={selected.key} name={selected.name} avatar={selected.avatar} size={36}/>:<span>{txt('Conversation','会话')}</span>}</div>
        <div className="inbox-messages" role="log" aria-label={txt('Conversation messages','聊天消息')}>{messages.isPending?<Loader2 className="animate-spin"/>:messages.data?.length?messages.data.map(m=><div key={m.id} className={`chat-row ${m.sender_key===identity?'outgoing':'incoming'}`}>{m.sender_key!==identity&&selected&&<PersonLink id={selected.key} name={selected.name} avatar={selected.avatar} size={30} hideName/>}<div className={`inbox-message ${m.sender_key===identity?'outgoing':'incoming'}`}><p className="whitespace-pre-wrap break-words">{m.content}</p><div className="flex justify-end gap-2 text-xs mt-2 opacity-70"><time>{new Date(m.created_at).toLocaleTimeString(zh?'zh-CN':'en-MY',{hour:'2-digit',minute:'2-digit'})}</time>{m.sender_key===identity&&<span>{m.read_at?txt('Read','已读'):txt('Sent','已发送')}</span>}</div></div></div>):<p className="text-muted-foreground text-sm">{txt('No messages yet.','暂时没有消息。')}</p>}<div ref={bottom}/></div>
        <form onSubmit={submit} className="flex items-end gap-3 border-t border-border p-4"><Textarea aria-label={txt('Message','消息')} value={text} onChange={e=>setText(e.target.value)} maxLength={2000} rows={2} placeholder={txt('Message…','消息…')} disabled={busy} className="resize-none min-w-0"/><Button variant="sport" size="icon" type="submit" aria-label={txt('Send message','发送消息')} disabled={busy||!text.trim()||!selected||messages.isError}>{busy?<Loader2 className="animate-spin"/>:<Send size={18}/>}</Button></form>
      </>}</div>
    </div>}
  </section>;
}
function Enquiries({identity,zh}:{identity:string;zh:boolean}) {
  const get=useServerFn(loadEnquiries);
  const q=useQuery({queryKey:['enquiries',identity],queryFn:()=>get({data:{identity}})});
  if(q.isPending) return <Loader2 aria-label="Loading enquiries" className="animate-spin"/>;
  if(q.error) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  if(!q.data.length) return <p className="text-muted-foreground py-8">{zh?'暂时没有合作咨询。':'No enquiries yet.'}</p>;
  return <div className="max-w-3xl">{q.data.map(e=><div key={e.id} className={`flex items-start gap-3 border-b border-border py-5 ${!e.read_at?'bg-muted':''}`}><Mail size={18} className="text-primary shrink-0 mt-1"/><div className="min-w-0 flex-1"><Link to="/members/$id" params={{id:e.sender_key}} className="font-semibold">{e.name}</Link><p className="break-words text-sm mt-1">{e.content}</p><time className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString(zh?'zh-CN':'en-MY')}</time></div><Button variant="ghost" asChild><Link to="/inbox" search={{tab:'messages',thread:e.thread_id}}>{zh?'回复':'Reply'}</Link></Button></div>)}</div>;
}
