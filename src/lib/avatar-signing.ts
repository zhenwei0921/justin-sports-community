/**
 * Signs personal profile avatars on the server. Storage no longer allows open reads of avatars,
 * so callers pass profile rows they already read under RLS; a path is signed only when it sits in
 * that profile owner's own folder. Server-only: the admin client is loaded inside the function.
 */
export async function signProfileAvatars(rows: { id: string; avatar_path: string }[], expiresIn = 3600): Promise<Map<string, string>> {
  const paths = [...new Set(rows.filter(r => {
    if (!r.avatar_path) return false;
    const parts = r.avatar_path.split('/');
    return parts[0] === r.id && parts.length >= 2 && !parts.some(p => p === '' || p === '.' || p === '..');
  }).map(r => r.avatar_path))];
  if (!paths.length) return new Map();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const signed = await supabaseAdmin.storage.from('member-media').createSignedUrls(paths, expiresIn);
  return new Map((signed.data ?? []).filter(s => s.signedUrl && s.path).map(s => [s.path as string, s.signedUrl as string]));
}
