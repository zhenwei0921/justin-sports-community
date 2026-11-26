import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link, useRouterState, useNavigate } from '@tanstack/react-router';
import { X, Maximize2, Send, Loader2 } from 'lucide-react';
import { useAccount } from './account-provider';
import { Button } from './ui/button';
import { Conversation, ConversationContent, ConversationScrollButton } from './ai-elements/conversation';
import { Message, MessageContent, MessageResponse } from './ai-elements/message';
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from './ai-elements/prompt-input';
import { Shimmer } from './ai-elements/shimmer';
import { loadAiHistory, submitTeamEnquiry } from '@/lib/lin-yu-ai.functions';
import { aiTextSchema, isTeamQuestion } from '@/lib/lin-yu-ai';
import { supabase } from '@/integrations/supabase/client';
import { useLang } from '@/lib/i18n';
import avatar from '@/assets/lin-yu-home-1.jpg';

type ChatState = ReturnType<typeof useChat> & { historyReady: boolean };
const Context = createContext<ChatState | null>(null);
export function LinYuChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAccount();
  return user ? <SignedInChat key={user.id} userId={user.id}>{children}</SignedInChat> : <>{children}<FloatingChat /></>;
}
function SignedInChat({ userId, children }: { userId: string; children: ReactNode }) {
  const getHistory = useServerFn(loadAiHistory);
  const history = useQuery({ queryKey: ['lin-yu-ai', userId], queryFn: () => getHistory(), retry: false });
  const transport = useMemo(() => new DefaultChatTransport({ api: '/api/public/lin-yu', headers: async () => {
    const { data } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${data.session?.access_token ?? ''}` };
  } }), []);
  const chat = useChat({ id: userId, transport });
  const [historyReady, setHistoryReady] = useState(false);
  useEffect(() => { if (history.data && !historyReady) { chat.setMessages(history.data as UIMessage[]); setHistoryReady(true); } }, [history.data, historyReady, chat.setMessages]);
  useEffect(() => () => { void chat.stop(); }, [chat.stop]);
  return <Context.Provider value={{ ...chat, historyReady }}>{children}<FloatingChat />{history.error && <p role="alert" className="fixed bottom-24 right-6 z-50 bg-background text-destructive p-3 border border-border">{history.error.message}</p>}</Context.Provider>;
}
export function LinYuChatPanel() {
  const chat = useContext(Context);
  const { user, requireAccount } = useAccount();
  const { lang } = useLang(); const zh = lang === 'zh';
  const [text, setText] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const enquiry = useServerFn(submitTeamEnquiry); const navigate = useNavigate();
  const generating = chat?.status === 'submitted' || chat?.status === 'streaming';
  useEffect(() => { if (!generating) field.current?.focus(); }, [generating]);
  const lastQuestion = [...(chat?.messages ?? [])].reverse().find(m => m.role === 'user')?.parts.filter(p => p.type === 'text').map(p => p.text).join('') ?? '';
  async function submit(input: string) {
    if (!requireAccount() || !chat?.historyReady || generating) return;
    const result = aiTextSchema.safeParse(input);
    if (!result.success) { setError(zh ? '请输入最多 2,000 字的消息。' : 'Enter a message of up to 2,000 characters.'); return; }
    setError(''); chat.clearError(); setText(''); field.current?.focus();
    try { await chat.sendMessage({ text: result.data }); } catch (e) { setError(e instanceof Error ? e.message : 'Message not sent.'); }
  }
  return <div className="lin-yu-chat flex min-h-0 flex-1 flex-col">
    <div className="flex items-center gap-3 border-b border-border p-4"><img src={avatar} alt="Lin Yu" className="h-10 w-10 rounded-full object-cover"/><div><h2 className="font-semibold">Lin Yu AI · 林雨</h2><p className="text-xs text-muted-foreground">{zh ? 'JustIn Sports 社群助手' : 'JustIn Sports community assistant'}</p></div></div>
    <Conversation className="min-h-0"><ConversationContent>
      {!chat?.messages.length && <div className="py-10 text-center"><img src={avatar} alt="Lin Yu" className="mx-auto mb-4 h-20 w-20 rounded-full object-cover"/><p>{zh ? '今天想参加什么运动？' : 'What would you like to play today?'}</p></div>}
      {chat?.messages.map(m => <Message from={m.role} key={m.id}><MessageContent className={m.role === 'user' ? 'bg-primary text-primary-foreground' : ''}>{m.parts.map((p, i) => p.type === 'text' ? <MessageResponse key={i}>{p.text}</MessageResponse> : p.type === 'reasoning' ? <details key={i} className="text-xs text-muted-foreground"><summary>{zh ? '思考' : 'Thinking'}</summary><MessageResponse>{p.text}</MessageResponse></details> : null)}</MessageContent></Message>)}
      {chat?.status === 'submitted' && <Shimmer>{zh ? '林雨正在思考…' : 'Lin Yu is thinking…'}</Shimmer>}
    </ConversationContent><ConversationScrollButton /></Conversation>
    {(error || chat?.error) && <p role="alert" className="text-destructive px-4 py-2 text-sm break-words">{error || chat?.error?.message}</p>}
    {isTeamQuestion(lastQuestion) && <div className="px-4 py-2"><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { const result = await enquiry({ data: { text: lastQuestion } }); await navigate({ to: '/inbox', search: { tab: 'messages', thread: result.threadId } }); } catch (e) { setError(e instanceof Error ? e.message : 'Enquiry not sent.'); } finally { setBusy(false); } }}>{busy ? <Loader2 className="animate-spin"/> : <Send size={16}/>} {zh ? '发送询问给团队' : 'Send enquiry to team'}</Button></div>}
    {!user ? <Button className="m-4" variant="sport" onClick={requireAccount}>{zh ? '登录与林雨聊天' : 'Sign in to chat'}</Button> : <div className="p-4 border-t border-border"><PromptInput onSubmit={({text: input}) => submit(input)}><PromptInputTextarea ref={field} aria-label={zh ? '给林雨的消息' : 'Message Lin Yu'} value={text} onChange={e => setText(e.target.value)} maxLength={2000} disabled={!chat?.historyReady} placeholder={zh ? '问林雨…' : 'Ask Lin Yu…'} autoFocus/><PromptInputFooter className="justify-end"><PromptInputSubmit status={chat?.status ?? 'ready'} onStop={() => void chat?.stop()} disabled={!generating && (!chat?.historyReady || !text.trim())} /></PromptInputFooter></PromptInput></div>}
  </div>;
}
function FloatingChat() {
  const [open, setOpen] = useState(false); const { lang } = useLang();
  const pathname = useRouterState({ select: s => s.location.pathname });
  if (pathname === '/inbox' || pathname === '/lin-yu-chat') return null;
  return <div className="linyu-floating-chat fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
    {open && <div className="flex h-[min(650px,calc(100dvh-120px))] w-[min(400px,calc(100vw-40px))] flex-col rounded-md border border-border bg-background shadow-lg"><div className="flex justify-end gap-1 border-b border-border p-2"><Button variant="ghost" size="icon" asChild><Link to="/lin-yu-chat" aria-label="Open Lin Yu chat"><Maximize2 size={18}/></Link></Button><Button variant="ghost" size="icon" aria-label="Close Lin Yu chat" onClick={() => setOpen(false)}><X size={18}/></Button></div><LinYuChatPanel /></div>}
    <Button variant="outline" className="h-14 gap-3 rounded-full pl-1 pr-5" onClick={() => setOpen(v => !v)} aria-label="Chat with Lin Yu"><img src={avatar} alt="" className="h-11 w-11 rounded-full object-cover"/>{lang === 'zh' ? '聊聊 · 林雨' : 'Chat · Lin Yu'}</Button>
  </div>;
}