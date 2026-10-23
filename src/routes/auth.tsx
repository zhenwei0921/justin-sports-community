import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { safeReturnPath } from '@/lib/account';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';

export const Route = createFileRoute('/auth')({
  validateSearch: (s: Record<string,unknown>) => ({ mode:s['mode'] === 'signup' ? 'signup' as const : 'signin' as const, redirect:safeReturnPath(s['redirect']) }),
  head: () => ({ meta:[{ title:'Member Sign In | JustIn Sports' },{ name:'description',content:'Join JustIn Sports or sign in to your member account.' },{ property:'og:title',content:'Member Sign In | JustIn Sports' },{ property:'og:description',content:'Your sports community starts here.' },{ property:'og:type',content:'website' },{ name:'twitter:card',content:'summary_large_image' }] }),
  component: Auth,
});
function Auth() {
  const { mode,redirect } = Route.useSearch(); const navigate = useNavigate(); const { lang } = useLang();
  const { user,account,loading } = useAccount();
  const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const [notice,setNotice] = useState(''); const [forgot,setForgot] = useState(false);
  const txt = (en:string,zh:string) => lang === 'zh' ? zh : en;
  useEffect(() => { if (!loading && user && account) { const stored = sessionStorage.getItem('justin-auth-return'); sessionStorage.removeItem('justin-auth-return'); void navigate({ to:account.profile.onboarding_complete ? safeReturnPath(stored ?? redirect) : '/my-profile',replace:true }); } },[user,account,loading,navigate,redirect]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setError(''); setNotice('');
    const form = new FormData(e.currentTarget); const email = String(form.get('email')).trim(); const password = String(form.get('password') ?? '');
    try {
      if (forgot) { const result = await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`}); if (result.error) throw result.error; setNotice(txt('Check your email for the password reset link.','请查看邮件中的重设密码链接。')); }
      else if (mode === 'signup') {
        sessionStorage.setItem('justin-auth-return',redirect);
        const result = await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{name:String(form.get('name')).trim()}}});
        if (result.error) throw result.error;
        if (!result.data.session) setNotice(txt('Check your email to confirm your account before signing in.','请先点击邮件中的链接确认账户，再登录。'));
      } else { const result = await supabase.auth.signInWithPassword({email,password}); if (result.error) throw result.error; }
    } catch(e) { setError(e instanceof Error ? e.message : 'Sign in failed.'); } finally { setBusy(false); }
  }
  async function google() { if(busy) return; setBusy(true); setError(''); sessionStorage.setItem('justin-auth-return',redirect); try { const result = await lovable.auth.signInWithOAuth('google',{redirect_uri:window.location.origin}); if(result.error) throw result.error; } catch(e) {setError(e instanceof Error ? e.message : 'Google sign in unavailable.');} finally {setBusy(false);} }
  return <section className="site-container section"><div className="mx-auto max-w-md"><p className="section-label mb-4">JUSTIN SPORTS</p><h1 className="section-heading mb-8">{forgot ? txt('RESET PASSWORD.','重设密码。') : mode === 'signup' ? txt('JOIN THE CREW.','加入伙伴。') : txt('WELCOME BACK.','欢迎回来。')}</h1>
    {!forgot && <Button variant="outline" className="mb-6 w-full" disabled={busy} onClick={google}>{txt('Continue with Google','使用 Google 继续')}<ArrowUpRight /></Button>}
    <form className="phase-form" onSubmit={submit}>{!forgot && mode === 'signup' && <label>{txt('Name','姓名')}<Input name="name" autoComplete="name" required maxLength={100} /></label>}<label>{txt('Email','邮箱')}<Input name="email" type="email" autoComplete="email" required maxLength={255} /></label>{!forgot && <label>{txt('Password','密码')}<Input name="password" type="password" required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>}{error && <p role="alert" className="text-destructive">{error}</p>}{notice && <p role="status" className="text-primary">{notice}</p>}<Button variant="sport" type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <ArrowUpRight />}{forgot ? txt('Send reset link','发送重设链接') : mode === 'signup' ? txt('Create account','创建账户') : txt('Sign In','登录')}</Button></form>
    <div className="mt-5 flex flex-wrap gap-2"><Button variant="link" onClick={() => {setForgot(false);setNotice('');setError('');void navigate({to:'/auth',search:{mode:mode === 'signup' ? 'signin' : 'signup',redirect}});}}>{mode === 'signup' ? txt('Already a member? Sign in','已有账户？登录') : txt('Create an account','创建账户')}</Button><Button variant="link" onClick={() => {setForgot(!forgot);setNotice('');setError('');}}>{forgot ? txt('Back to sign in','返回登录') : txt('Forgot password?','忘记密码？')}</Button></div>
  </div></section>;
}