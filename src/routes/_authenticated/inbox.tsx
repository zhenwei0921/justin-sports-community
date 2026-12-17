import { ChatMessageContent } from '@/components/club-share-card';
import { MyCommunities } from '@/components/my-communities';
import { CreateGroupDialog } from '@/components/create-group-dialog';
import { GroupConversation } from '@/components/group-conversation';
import { loadGroups } from '@/lib/group-chat.functions';
import { messagePreview, relativeTime } from '@/lib/group-chat';
import { loadEnquiries } from '@/lib/lin-yu-ai.functions';
import { loadMyClubs } from '@/lib/club-chat.functions';
import { MessageTick, TabBadge } from '@/components/chat-ticks';
import { messageTick } from '@/lib/chat-status';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Bell, CheckCheck, Loader2, Mail, MessageCircle, Send, ArrowLeft, Plus, Paperclip, X, Mic, Square, Users, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { ChatAttachment, chatMediaList } from '@/components/chat-attachments';
import { OutboxBubbles, useOutbox } from '@/components/chat-outbox';
import { z } from 'zod';
import { PersonLink, PersonAvatar } from '@/components/person-link';
import { QuickProfile } from '@/components/quick-profile';
import { NewChatPicker } from '@/components/new-chat-picker';
import { findMerchant } from '@/lib/catalog';
import { noticeClubId, noticeTarget } from '@/lib/notification-links';
import { managedPages } from '@/lib/managed-pages';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LinYuChatPanel } from '@/components/lin-yu-chat';
import { incomingUnreadIds, chatAttachmentKind, CHAT_ATTACHMENT_MAX_BYTES, type ChatAttachmentKind } from '@/lib/inbox';
import { loadInbox, loadMessages, markChatRead, markNotificationRead, markNotificationsRead, openChat, sendMessage } from '@/lib/inbox.functions';

const searchSchema = z.object({thread:z.string().uuid().optional().catch(undefined),group:z.string().uuid().optional().catch(undefined),tab:z.enum(['messages','notifications','ai','community','enquiries']).default('messages').catch('messages')});
export const Route = createFileRoute('/_authenticated/inbox')({
  validateSearch:searchSchema,
  head:()=>({meta:[{title:'Inbox & Notifications | JustIn Sports'},{name:'description',content:'Your private JustIn Sports member conversations and community notifications.'},{property:'og:title',content:'Inbox & Notifications | JustIn Sports'},{property:'og:description',content:'Member conversations and sports community updates.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component:InboxPage,
});

function noticeText(kind:string,target:string,txt:(en:string,zh:string)=>string){
  const club=findMerchant(noticeClubId(kind,target))?.name ?? txt('your club','你的社团');
  if(kind==='like')return txt('liked your post.','赞了你的贴文。');
  if(kind==='comment')return txt('commented on your post.','评论了你的贴文。');
  if(kind==='post')return txt('shared a new post.','发布了新贴文。');
  if(kind==='forum')return txt(`posted in the ${club} forum.`,`在 ${club} 论坛发布了帖子。`);
  if(kind==='forum_like')return txt(`liked your topic in the ${club} forum.`,`赞了你在 ${club} 论坛的主题。`);
  if(kind==='forum_reply')return txt(`replied to your topic in the ${club} forum.`,`回复了你在 ${club} 论坛的主题。`);
  if(kind==='join')return txt(`joined ${club}.`,`加入了 ${club}。`);
  if(kind==='join_request')return txt(`asked to join ${club}. Review it in Manage.`,`申请加入 ${club}，请在管理中审核。`);
  if(kind==='announcement')return txt(`posted an announcement in ${club}.`,`在 ${club} 发布了公告。`);
  if(kind==='join_approved')return txt('approved your request to join. Welcome!','已通过你的加入申请，欢迎！');
  if(kind==='join_declined')return txt('declined your request to join.','未通过你的加入申请。');
  if(kind==='event_ticket')return txt('confirmed your place. Tap to open your ticket.','已确认你的名额，点击查看电子票。');
  if(kind==='event_promoted')return txt('A place opened up and it is yours. Tap to open your ticket.','有名额空出，你已从候补递补成功，点击查看电子票。');
  if(kind==='event_signup')return txt('signed up for your event.','报名了你的活动。');
  if(kind==='enquiry')return txt('sent a team enquiry via Lin Yu AI.','通过林雨 AI 提交了合作咨询。');
  return txt('followed you.','关注了你。');
}
function InboxPage() {
  const {user,identity,account} = useAccount();
  const key = identity || user?.id || '';
  return <InboxView key={key} identity={key} name={account?.identities.find(i=>i.id===key)?.name ?? account?.profile.name ?? ''} />;
}
function InboxView({identity,name}:{identity:string;name:string}) {
  const { lang } = useLang(); const zh=lang==='zh'; const txt=(en:string,ch:string)=>zh?ch:en;
  const {account,user,switchIdentity}=useAccount();const {thread,tab,group}=Route.useSearch();const [newGroup,setNewGroup]=useState(false);const getGroups=useServerFn(loadGroups);const groups=useQuery({queryKey:['groups',identity],queryFn:()=>getGroups({data:{identity}}),enabled:!!identity,refetchInterval:10000}); const navigate=useNavigate();const cache=useQueryClient();
  const getInbox=useServerFn(loadInbox);const getMessages=useServerFn(loadMessages);const send=useServerFn(sendMessage);const read=useServerFn(markChatRead);const clear=useServerFn(markNotificationsRead);const start=useServerFn(openChat);const readNotice=useServerFn(markNotificationRead);
  const [text,setText]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [newChat,setNewChat]=useState(false);const [file,setFile]=useState<File|null>(null);const fileInput=useRef<HTMLInputElement>(null);const recorder=useRef<MediaRecorder|null>(null);const [recording,setRecording]=useState(false);
  const bottom=useRef<HTMLDivElement>(null);
  const openPane=!!(thread||group);
  // Unread totals per Inbox tab; they reuse the same cached lists the tabs themselves show.
  const getClubs=useServerFn(loadMyClubs);const getEnq=useServerFn(loadEnquiries);const isTeam=!!account?.identities.some(i=>i.id==='justin-sports');
  const clubsQ=useQuery({queryKey:['my-clubs',identity],queryFn:()=>getClubs({data:{identity}}),enabled:!!identity,refetchInterval:15000});
  const enqQ=useQuery({queryKey:['enquiries',identity],queryFn:()=>getEnq({data:{identity}}),enabled:!!identity&&isTeam,refetchInterval:30000});
  const clubUnread=(clubsQ.data ?? []).reduce((n,c)=>n+c.unread,0);const enqUnread=(enqQ.data ?? []).filter(e=>!e.read_at).length;
  const sendAsOptions=[...(user?[{id:user.id,name:account?.profile.name||txt('Me','我'),top:user.id}]:[]),...(account?.identities ?? []).map(i=>({id:i.id,name:i.name,top:i.id})),...(account?.identities.some(i=>i.id==='justin-sports')?managedPages().map(p=>({id:p.id,name:p.name,top:'justin-sports'})):[])];
  const [newAs,setNewAs]=useState(identity);
  async function speakAs(optionId:string,recipientKey:string,current?:string):Promise<boolean>{
    const o=sendAsOptions.find(x=>x.id===optionId); if(!o||o.id===current)return false;
    if(o.id===recipientKey){setError(txt('Choose another identity — you cannot message yourself.','请选择其他身份，不能给自己发消息。'));return false;}
    setBusy(true);setError('');
    try{const r=await start({data:{identity:o.top,recipient:recipientKey,as:o.id}});await navigate({to:'/inbox',search:{thread:r.id,tab:'messages'}});if(o.top!==identity)await switchIdentity(o.top);await refresh();return true;}
    catch(e){setError(e instanceof Error?e.message:txt('Chat unavailable.','无法开启聊天。'));return false;}finally{setBusy(false);}
  }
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
  useEffect(()=>()=>{if(recorder.current?.state==='recording')recorder.current.stop();},[]);
  async function toggleVoice(){
    if(recording){recorder.current?.stop();return;}
    setError('');
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))??'';
      const rec=new MediaRecorder(stream,type?{mimeType:type}:undefined);const chunks:Blob[]=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());setRecording(false);const mime=(rec.mimeType||type||'audio/webm').split(';')[0] ?? 'audio/webm';const ext=mime.includes('mp4')?'m4a':mime.includes('ogg')?'ogg':'webm';const blob=new Blob(chunks,{type:mime});if(!blob.size)return;if(blob.size>CHAT_ATTACHMENT_MAX_BYTES){setError(txt('Voice messages can be up to 25 MB.','语音消息最大 25 MB。'));return;}setFile(new File([blob],`voice-message-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.${ext}`,{type:mime}));};
      recorder.current=rec;rec.start();setRecording(true);
    }catch{setError(txt('Microphone access was blocked. Allow it in your browser to record.','无法使用麦克风，请在浏览器中允许后再录音。'));}
  }
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[messages.data?.length]);
  const media=chatMediaList((messages.data ?? []).map(m=>({url:m.attachment_url,kind:m.attachment_kind,name:m.attachment_name})));
  async function deliver({text,file}:{text:string;file:File|null}){if(!thread)return;let uploaded='';try{let attachment:{path:string;kind:ChatAttachmentKind;name:string}|undefined;if(file){if(!user)throw new Error(txt('Please sign in again.','请重新登录。'));const ext=(file.name.split('.').pop()||'bin').replace(/[^A-Za-z0-9]/g,'').slice(0,10)||'bin';const path=`${user.id}/direct-chats/${thread}/${crypto.randomUUID()}.${ext}`;const up=await supabase.storage.from('member-media').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});if(up.error)throw new Error(txt('The attachment could not be uploaded.','附件上传失败。'));uploaded=path;attachment={path,kind:chatAttachmentKind(file.type),name:file.name.slice(0,160)};}await send({data:{identity,threadId:thread,text,attachment}});uploaded='';await refresh();}finally{if(uploaded)void supabase.storage.from('member-media').remove([uploaded]);}}
  const outbox=useOutbox(`${identity}:${thread ?? ''}`,deliver);
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[outbox.items.length]);
  // The message appears in the conversation at once; if it cannot be delivered it keeps a red "!" and can be resent with one tap.
  function submit(e:FormEvent){e.preventDefault();if(!thread||recording||(!text.trim()&&!file))return;outbox.send(text,file);setText('');setFile(null);setError('');}
  async function openNotification(notification:NonNullable<typeof inbox.data>['notifications'][number]){setError('');try{await readNotice({data:{identity,notificationId:notification.id}});await refresh();const to=noticeTarget(notification.kind,notification.target_id,notification.actor_key);if(to.to==='/inbox')await navigate({to:'/inbox',search:{tab:to.tab,thread:undefined}});else if(to.to==='/communities/$id')await navigate({to:'/communities/$id',params:{id:to.id},search:{tab:to.tab,post:to.post}});else if(to.to==='/events/$id')await navigate({to:'/events/$id',params:{id:to.id},search:to.ticket?{ticket:'1'}:{}});else if(to.to==='/store/')await navigate({to:'/store/',search:{section:to.section,order:notification.orderNumber ?? to.id}});else await navigate({to:to.to,params:{id:to.id}});}catch(e){setError(e instanceof Error?e.message:'Notification unavailable.');}}
  async function startChat(id:string){if(busy||!id)return;if(id===newAs){setError(txt('Choose another identity — you cannot message yourself.','请选择其他身份，不能给自己发消息。'));return;}setBusy(true);setError('');try{if(newAs!==identity){setBusy(false);if(await speakAs(newAs,id))setNewChat(false);return;}const result=await start({data:{identity,recipient:id}});await refresh();setNewChat(false);await navigate({to:'/inbox',search:{thread:result.id,tab:'messages'}});}catch(e){setError(e instanceof Error?e.message:txt('Chat unavailable.','无法开启聊天。'));}finally{setBusy(false);}}
  return <section className="site-container section inbox-page">
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6"><div><p className="section-label mb-2">{name}</p><h1 className="section-heading">{txt('INBOX.','收件箱。')}</h1></div><div className="flex gap-2"><Button variant={tab==='messages'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'messages',thread}})}><Mail size={18}/>{txt('Messages','消息')}<TabBadge zh={zh} n={(inbox.data?.chats ?? []).reduce((n,c)=>n+c.unread,0)+(groups.data ?? []).reduce((n,g)=>n+g.unread,0)}/></Button><Button variant={tab==='notifications'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'notifications',thread:undefined}})}><Bell size={18}/>{txt('Notifications','通知')}{!!inbox.data?.notifications.filter(n=>!n.read_at).length && <span>{inbox.data.notifications.filter(n=>!n.read_at).length}</span>}</Button></div></div>
    <div className="mb-4"><Button variant={tab==='ai'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'ai',thread:undefined}})}>Lin Yu AI · 林雨</Button><Button className="ml-2" variant={tab==='community'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'community',thread:undefined}})}>{txt('My Clubs','我的俱乐部')}<TabBadge zh={zh} n={clubUnread}/></Button>{account?.identities.some(i=>i.id==='justin-sports')&&<Button className="ml-2" variant={tab==='enquiries'?'sport':'outline'} onClick={()=>void navigate({to:'/inbox',search:{tab:'enquiries',thread:undefined}})}>{txt('Enquiries','咨询')}<TabBadge zh={zh} n={enqUnread}/></Button>}</div>
    {(error||inbox.error||messages.error)&&<p role="alert" className="text-destructive mb-4">{error||inbox.error?.message||messages.error?.message}</p>}
    {tab==='enquiries'?<Enquiries identity={identity} zh={zh} />:tab==='community'?<MyCommunities />:tab==='ai'?<div className="flex h-[min(760px,calc(100dvh-290px))] min-h-96 flex-col border border-border"><LinYuChatPanel /></div>:
    inbox.isPending?<Loader2 aria-label="Loading Inbox" className="animate-spin"/>:tab==='notifications'?<div className="max-w-3xl">
      <div className="flex justify-end mb-4"><Button variant="outline" disabled={busy||!inbox.data?.notifications.some(n=>!n.read_at)} onClick={async()=>{setBusy(true);setError('');try{await clear({data:{identity}});await refresh();}catch(e){setError(e instanceof Error?e.message:'Please try again.');}finally{setBusy(false);}}}><CheckCheck size={18}/>{txt('Mark all read','全部已读')}</Button></div>
      {!inbox.data?.notifications.length&&<p className="text-muted-foreground py-8">{txt('No notifications yet.','暂时没有通知。')}</p>}
      {inbox.data?.notifications.map(n=><div key={n.id} className={`flex items-start gap-3 border-b border-border py-5 ${!n.read_at?'bg-muted':''}`}>{n.kind==='store_order'?<span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted"><Package size={19}/></span>:<PersonLink id={n.actor_key} name={n.actorName} avatar={n.actorAvatar} size={40} hideName />}<div className="min-w-0 flex-1"><p className="break-words">{n.kind==='store_order'?<><b>JustIn Store</b> {txt('updated your order','更新了你的订单')} <b>{n.orderNumber ?? n.target_id}</b></>:<><PersonLink id={n.actor_key} name={n.actorName} hideAvatar /> {noticeText(n.kind,n.target_id,txt)}</>}</p>{n.kind==='store_order'&&<p className="mt-1 text-sm text-muted-foreground">{txt('Order status: ','订单状态：')}{n.orderStatus ?? txt('Updated','已更新')}</p>}<time className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString(zh?'zh-CN':'en-MY')}</time></div><Button variant="ghost" onClick={()=>void openNotification(n)}>{txt('View','查看')}</Button></div>)}
    </div>:<div className={`inbox-layout ${openPane?'has-thread':''}`}>
      <aside className="inbox-sidebar"><div className="flex items-center justify-between p-4 border-b border-border"><h2 className="font-semibold">{txt('Conversations','会话')}</h2><div className="flex"><Button variant="ghost" size="icon" aria-label={txt('New group','新建群组')} onClick={()=>setNewGroup(true)}><Users size={18}/></Button><Button variant="ghost" size="icon" aria-label={txt('New message','新消息')} onClick={()=>setNewChat(v=>!v)}><Plus size={18}/></Button></div></div><CreateGroupDialog open={newGroup} onOpenChange={setNewGroup} identity={identity} zh={zh} onCreated={id=>{void cache.invalidateQueries({queryKey:['groups',identity]});void navigate({to:'/inbox',search:{group:id,tab:'messages'}});}}/>
        {newChat&&<div className="p-4 space-y-3 border-b border-border">{sendAsOptions.length>1&&<label className="block text-sm">{txt('Send as','发送身份')}<select className="mt-2 w-full rounded-md border border-input bg-background p-2" value={newAs} onChange={e=>setNewAs(e.target.value)}>{sendAsOptions.map(o=>o.id===identity||o.top===identity||o.top===o.id?<option key={o.id} value={o.id}>{o.name}{o.top!==o.id?` · JustIn Sports`:''}</option>:null)}</select></label>}<NewChatPicker identity={identity} zh={zh} busy={busy} onPick={id=>void startChat(id)}/></div>}
        {inbox.isSuccess&&groups.isSuccess&&!inbox.data.chats.length&&!groups.data.length&&<p className="p-5 text-sm text-muted-foreground">{txt('No conversations yet.','暂时没有会话。')}</p>}
        {[...(inbox.data?.chats ?? []).map(c=>({type:'dm' as const,id:c.id,at:c.updatedAt,c})),...(groups.data ?? []).map(g=>({type:'group' as const,id:g.id,at:g.updatedAt,g}))].sort((a,b)=>b.at.localeCompare(a.at)).map(item=>item.type==='dm'?(()=>{const c=item.c;return <Button key={c.id} variant="ghost" className={`inbox-chat-item ${c.id===thread?'bg-muted':''}`} onClick={()=>{setError('');setText('');void navigate({to:'/inbox',search:{thread:c.id,tab:'messages'}});}}><PersonAvatar name={c.name} avatar={c.avatar} size={36}/><span className="min-w-0 flex-1 text-left"><span className="flex items-baseline gap-2"><span className="truncate font-semibold">{c.name}</span><time className={`ml-auto shrink-0 text-xs font-normal ${c.unread?'text-primary':'text-muted-foreground'}`}>{relativeTime(c.updatedAt,new Date(),zh)}</time></span><span className="block truncate text-xs text-muted-foreground">{c.preview?messagePreview(c.preview,c.previewKind,c.previewName,zh):txt('Start a conversation','开始会话')}</span></span>{c.unread>0&&<span className="rounded-full bg-primary text-primary-foreground px-2 text-xs">{c.unread}</span>}</Button>;})():(()=>{const g=item.g;return <Button key={g.id} variant="ghost" className={`inbox-chat-item ${g.id===group?'bg-muted':''}`} onClick={()=>{setError('');void navigate({to:'/inbox',search:{group:g.id,tab:'messages'}});}}>{g.avatar?<img src={g.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover"/>:<span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted"><Users size={18} className="text-primary"/></span>}<span className="min-w-0 flex-1 text-left"><span className="flex items-baseline gap-2"><span className="truncate font-semibold">{g.title}</span><time className={`ml-auto shrink-0 text-xs font-normal ${g.unread?'text-primary':'text-muted-foreground'}`}>{relativeTime(g.updatedAt,new Date(),zh)}</time></span><span className="block truncate text-xs text-muted-foreground">{g.preview?`${g.sender==='You'?txt('You','你'):g.sender}: ${g.preview}`:txt(`${g.members} members · say hello`,`${g.members} 位成员 · 打个招呼`)}</span></span>{g.unread>0&&<span className="rounded-full bg-primary text-primary-foreground px-2 text-xs">{g.unread}</span>}</Button>;})())}
      </aside>
      <div className="inbox-conversation">{group?<GroupConversation key={group} groupId={group} identity={identity} zh={zh} onBack={()=>void navigate({to:'/inbox',search:{tab:'messages'}})}/>:thread&&inbox.isSuccess&&!selected?<div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><p>{txt('Conversation unavailable.','此会话无法访问。')}</p><Button variant="outline" onClick={()=>void navigate({to:'/inbox',search:{tab:'messages',thread:undefined}})}>{txt('Back to conversations','返回会话')}</Button></div>:!thread?<div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><MessageCircle size={40}/><p>{txt('Your conversations','你的会话')}</p><Button variant="sportOutline" onClick={()=>void startChat('justin-sports')}>{txt('Message JustIn Sports','联系 JustIn Sports')}</Button></div>:<>
        <div className="flex items-center gap-3 p-4 border-b border-border"><Button variant="ghost" size="icon" className="md:hidden" aria-label={txt('Back to conversations','返回会话')} onClick={()=>void navigate({to:'/inbox',search:{thread:undefined,tab:'messages'}})}><ArrowLeft size={18}/></Button>{selected?<QuickProfile id={selected.key} name={selected.name} avatar={selected.avatar} size={36} showName/>:<span>{txt('Conversation','会话')}</span>}</div>
        <div className="inbox-messages" role="log" aria-label={txt('Conversation messages','聊天消息')}>{messages.isPending?<Loader2 className="animate-spin"/>:messages.data?.length?messages.data.map(m=><div key={m.id} className={`chat-row ${m.sender_key===identity?'outgoing':'incoming'}`}>{m.sender_key!==identity&&selected&&<QuickProfile id={selected.key} name={selected.name} avatar={selected.avatar} size={30}/>}<div className={`inbox-message ${m.sender_key===identity?'outgoing':'incoming'}`}>{m.attachment_url&&m.attachment_kind&&<ChatAttachment url={m.attachment_url} kind={m.attachment_kind} name={m.attachment_name ?? 'file'} gallery={media}/>}{!(m.attachment_url&&m.content===`📎 ${m.attachment_name}`)&&<ChatMessageContent text={m.content}/>}<div className="flex justify-end gap-2 text-xs mt-2 opacity-70"><time>{new Date(m.created_at).toLocaleTimeString(zh?'zh-CN':'en-MY',{hour:'2-digit',minute:'2-digit'})}</time>{m.sender_key===identity&&<MessageTick state={messageTick(m)} zh={zh}/>}</div></div></div>):<p className="text-muted-foreground text-sm">{txt('No messages yet.','暂时没有消息。')}</p>}<OutboxBubbles outbox={outbox}/><div ref={bottom}/></div>
        <form onSubmit={submit} className="border-t border-border p-4">{selected&&sendAsOptions.length>1&&<label className="mb-2 flex items-center gap-2 text-xs text-muted-foreground"><span className="shrink-0">{txt('Send as','发送身份')}</span><select aria-label={txt('Send as','发送身份')} className="min-w-0 flex-1 rounded-md border border-input bg-background p-1.5 text-sm text-foreground" value={selected.own} disabled={busy} onChange={e=>void speakAs(e.target.value,selected.key,selected.own)}>{!sendAsOptions.some(o=>o.id===selected.own)&&<option value={selected.own}>{selected.own}</option>}{sendAsOptions.map(o=><option key={o.id} value={o.id}>{o.name}{o.top!==o.id?' · JustIn Sports':''}</option>)}</select></label>}{recording&&<p role="status" className="mb-2 text-sm text-primary">● {txt('Recording… tap stop when done','录音中…完成后点停止')}</p>}{file&&<div className="mb-2 flex items-center gap-2 text-sm"><Paperclip size={14}/><span className="truncate">{file.name}</span><Button type="button" variant="ghost" size="icon" aria-label={txt('Remove attachment','移除附件')} onClick={()=>setFile(null)}><X size={14}/></Button></div>}<div className="flex items-end gap-3"><input ref={fileInput} type="file" className="hidden" aria-label={txt('Attachment file','附件文件')} accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" onChange={e=>{const f=e.target.files?.[0]??null;e.target.value='';if(f&&f.size>CHAT_ATTACHMENT_MAX_BYTES){setError(txt('Attachments can be up to 25 MB.','附件最大 25 MB。'));return;}setFile(f);}}/><Button type="button" variant="outline" size="icon" aria-label={txt('Add photo, video, audio or file','添加照片、视频、音频或文件')} disabled={busy} onClick={()=>fileInput.current?.click()}><Paperclip size={18}/></Button><Button type="button" variant={recording?'sport':'outline'} size="icon" aria-label={recording?txt('Stop recording','停止录音'):txt('Record voice message','录制语音消息')} disabled={busy} onClick={()=>void toggleVoice()}>{recording?<Square size={18}/>:<Mic size={18}/>}</Button><Textarea aria-label={txt('Message','消息')} value={text} onChange={e=>setText(e.target.value)} maxLength={2000} rows={2} placeholder={txt('Message…','消息…')} disabled={busy} className="resize-none min-w-0"/><Button variant="sport" size="icon" type="submit" aria-label={txt('Send message','发送消息')} disabled={busy||recording||(!text.trim()&&!file)||!selected||messages.isError}>{busy?<Loader2 className="animate-spin"/>:<Send size={18}/>}</Button></div></form>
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
