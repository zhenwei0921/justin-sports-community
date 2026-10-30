import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { inboxUnreadCount } from '@/lib/inbox.functions';

export function InboxLink() {
  const { user,identity } = useAccount(); const { lang } = useLang();
  const key=identity||user?.id||'';
  const count = useServerFn(inboxUnreadCount);
  const query = useQuery({queryKey:['inbox-unread',user?.id,key],queryFn:()=>count({data:{identity:key}}),enabled:!!user&&!!key,refetchInterval:20000});
  return <Button variant="ghost" size="icon" asChild><Link to="/inbox" search={{thread:undefined,tab:'messages'}} aria-label={lang==='zh'?'收件箱':'Inbox'} className="relative"><Mail />{!!query.data && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-xs text-primary-foreground">{query.data>99?'99+':query.data}</span>}</Link></Button>;
}