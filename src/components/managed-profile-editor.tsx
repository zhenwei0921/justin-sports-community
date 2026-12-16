import { personAvatar, merchantAvatar } from '@/lib/default-avatar';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link, useRouter } from '@tanstack/react-router';
import { getManagedProfile, updateManagedProfile } from '@/lib/account.functions';
import { accountLabels, managedProfileSchema, validateAvatar, type editableIdentityIds } from '@/lib/account';
import { useAccount } from '@/components/account-provider';
import { useCommunity } from '@/lib/members';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Check, Loader2, UserRound } from 'lucide-react';
import logo from '@/assets/justin-logo.jpg.asset.json';

export function ManagedProfileEditor({ id, zh }: { id: typeof editableIdentityIds[number]; zh: boolean }) {
  const load = useServerFn(getManagedProfile);
  const { user } = useAccount();
  const query = useQuery({queryKey:['managed-profile',user?.id,id],queryFn:()=>load({data:{id}}),retry:false});
  if (query.isPending) return <Loader2 className="animate-spin" />;
  if (query.error) return <p role="alert">{query.error.message}</p>;
  return <ManagedForm key={id} id={id} data={query.data} zh={zh} />;
}
function ManagedForm({id,data,zh}:{id:typeof editableIdentityIds[number];data:Awaited<ReturnType<typeof getManagedProfile>>;zh:boolean}) {
  const {user,refresh}=useAccount(); const {findMember}=useCommunity(); const member=findMember(id);
  const save=useServerFn(updateManagedProfile); const client=useQueryClient(); const router=useRouter();
  const txt=(en:string,ch:string)=>zh?ch:en;
  const [avatarPath,setAvatarPath]=useState(data.profile?.avatar_path??'');
  const [avatar,setAvatar]=useState(data.avatar || member?.avatar || (id==='justin-sports'?logo.url:''));
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [saved,setSaved]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;setBusy(true);setError('');setSaved(false);
    const f=new FormData(e.currentTarget);
    try {
      const profile=managedProfileSchema.parse({identity_id:id,name:f.get('name'),label:f.get('label'),bio:f.get('bio'),location:f.get('location'),avatar_path:avatarPath});
      await save({data:profile});await client.invalidateQueries({queryKey:['managed-profile']});await client.invalidateQueries({queryKey:['public-managed-profiles']});await refresh();await router.invalidate();setSaved(true);
    }catch(e){setError(e instanceof Error?e.message:'Could not save.');}finally{setBusy(false);}
  }
  return <form className="phase-form" onSubmit={submit}>
    <div className="flex flex-wrap items-center gap-5 mb-4"><img src={avatar||(id==='lin-yu'||id==='jia-xin'?personAvatar(id):merchantAvatar())} alt={id} className="w-24 h-24 rounded-full object-cover"/><label>{txt('Profile photo','头像')}<input type="file" aria-label={txt('Profile photo','头像')} accept="image/jpeg,image/png,image/webp" disabled={busy} className="max-w-44 text-xs" onChange={async e=>{
      const file=e.target.files?.[0];e.target.value='';if(!file||!user)return;setBusy(true);setError('');setSaved(false);
      try{validateAvatar(file);const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path=`${user.id}/${id}/avatar-${crypto.randomUUID()}.${ext}`;
        const upload=await supabase.storage.from('member-media').upload(path,file,{contentType:file.type});if(upload.error)throw upload.error;
        const signed=await supabase.storage.from('member-media').createSignedUrl(path,3600);if(signed.error)throw signed.error;setAvatarPath(path);setAvatar(signed.data.signedUrl);
      }catch(e){setError(e instanceof Error?e.message:'Upload failed.');}finally{setBusy(false);}
    }}/></label></div>
    <div className="phase-form-row"><label>{txt('Name','姓名')}<Input name="name" required maxLength={100} defaultValue={data.profile?.name??member?.name??'JustIn Sports'}/></label><label>{txt('Account label','账户类别')}<select name="label" defaultValue={data.profile?.label??(id==='justin-sports'?'club':'athlete')}>{accountLabels.map(label=><option key={label} value={label}>{label}</option>)}</select></label></div>
    <label>{txt('Bio','简介')}<Textarea name="bio" maxLength={1500} rows={3} defaultValue={data.profile?.bio??member?.bio??''}/></label>
    <label>{txt('Location','地点')}<Input name="location" maxLength={150} defaultValue={data.profile?.location??''}/></label>
    {error&&<p role="alert" className="text-destructive">{error}</p>}{saved&&<p role="status" className="text-primary">{txt('Profile saved.','资料已保存。')}</p>}
    <div className="flex flex-wrap gap-3"><Button variant="sport" type="submit" disabled={busy}>{busy?<Loader2 className="animate-spin"/>:<Check/>}{txt('Save profile','保存资料')}</Button><Button variant="outline" asChild><Link to="/members/$id" params={{id}}>{txt('View public profile','查看公开主页')}</Link></Button></div>
  </form>;
}