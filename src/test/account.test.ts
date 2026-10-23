import { describe, it, expect } from 'vitest';
import { safeReturnPath, validateAvatar, canManageSite, profileSchema, managedIdentityIds } from '@/lib/account';
describe('Phase 4 account boundaries',()=>{
  it('keeps auth returns on the same origin',()=>{expect(safeReturnPath('//example.com')).toBe('/my-profile');expect(safeReturnPath('/\\example.com')).toBe('/my-profile');expect(safeReturnPath('/community?post=s1')).toBe('/community?post=s1');});
  it('allows only the three designated managed identities',()=>{expect(managedIdentityIds).toEqual(['zhen-wei','justin-sports','lin-yu']);});
  it('limits site management to authorized JustIn Sports',()=>{expect(canManageSite('justin-sports',true)).toBe(true);expect(canManageSite('lin-yu',true)).toBe(false);expect(canManageSite('zhen-wei',true)).toBe(false);expect(canManageSite('justin-sports',false)).toBe(false);});
  it('rejects roles in place of editable labels',()=>{expect(profileSchema.safeParse({name:'Member',label:'admin',bio:'',location:'',avatar_path:'',sports:[],content_interests:[],skills:{},availability:''}).success).toBe(false);});
  it('rejects unsafe avatar formats and enforces 10 MB',()=>{expect(()=>validateAvatar({type:'image/svg+xml',size:100})).toThrow();expect(()=>validateAvatar({type:'image/jpeg',size:10*1024*1024+1})).toThrow();expect(()=>validateAvatar({type:'image/jpeg',size:10*1024*1024})).not.toThrow();});
});