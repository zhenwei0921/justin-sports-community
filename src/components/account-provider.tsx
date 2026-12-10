import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { getAccount, authorizeIdentity } from '@/lib/account.functions';
import { safeReturnPath } from '@/lib/account';

type AccountData = Awaited<ReturnType<typeof getAccount>>;
type AccountContext = { user: User | null; loading: boolean; account: AccountData | undefined; error: string; identity: string; actor: string; switchIdentity: (id: string) => Promise<void>; refresh: () => Promise<void>; requireAccount: () => boolean; signOut: () => Promise<void> };
const Context = createContext<AccountContext | null>(null);
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user,setUser] = useState<User | null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [identity,setIdentity] = useState('');
  const router = useRouter(); const navigate = useNavigate(); const client = useQueryClient();
  const load = useServerFn(getAccount); const authorize = useServerFn(authorizeIdentity);
  const query = useQuery({ queryKey: ['account',user?.id], queryFn: () => load(), enabled: !!user, retry: false });
  useEffect(() => {
    let alive = true;
    const validate = async () => {
      const result = await supabase.auth.getUser();
      if (!alive) return;
      setUser(result.data.user); setLoading(false);
    };
    void validate();
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)) return;
      if (event === 'SIGNED_OUT') { setUser(null); setIdentity(''); void router.invalidate(); }
      else { void validate(); void router.invalidate(); void client.invalidateQueries(); }
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  },[router,client]);
  async function refresh() { await client.invalidateQueries({ queryKey:['account'] }); }
  function requireAccount() {
    if (!user) { void navigate({ to:'/auth', search:{ mode:'signin', redirect:safeReturnPath(router.state.location.href) } }); return false; }
    if (!query.data?.profile.onboarding_complete) { void navigate({ to:'/my-profile' }); return false; }
    return true;
  }
  async function signOut() {
    await client.cancelQueries(); client.clear();
    const result = await supabase.auth.signOut();
    if (result.error) { setError(result.error.message); return; }
    setUser(null); setIdentity('');
    await navigate({ to:'/auth', search:{mode:'signin',redirect:'/my-profile'},replace:true });
  }
  async function switchIdentity(id: string) {
    setError('');
    if (id === user?.id) { setIdentity(''); return; }
    if (id !== 'justin-sports' && id !== 'lin-yu' && id !== 'jia-xin') return;
    try { const result = await authorize({ data:{ id } }); setIdentity(result.id); }
    catch(e) { setError(e instanceof Error ? e.message : 'Identity unavailable.'); }
  }
  return <Context.Provider value={{ user,loading:loading || (!!user && query.isPending),account:query.data,error:error || (query.error?.message ?? ''),identity,actor:identity || user?.id || '',switchIdentity,refresh,requireAccount,signOut }}>{children}</Context.Provider>;
}
export function useAccount() { const value = useContext(Context); if (!value) throw new Error('Account provider is missing.'); return value; }