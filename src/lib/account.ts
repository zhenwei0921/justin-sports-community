import { z } from 'zod';

export const accountLabels = ['user', 'coach', 'athlete', 'club', 'academy', 'sports venue', 'merchant'] as const;
export const managedIdentityIds = ['zhen-wei', 'justin-sports', 'lin-yu'] as const;
export function safeReturnPath(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\\\r\n]/.test(value) && !value.startsWith('/auth') && !value.startsWith('/reset-password') ? value : '/my-profile';
}
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  label: z.enum(accountLabels),
  bio: z.string().trim().max(1500),
  location: z.string().trim().max(150),
  avatar_path: z.string().max(500),
  sports: z.array(z.string().max(50)).max(30),
  content_interests: z.array(z.string().max(50)).max(20),
  skills: z.record(z.enum(['beginner', 'intermediate', 'advanced'])),
  availability: z.string().trim().max(500),
});
export function validateAvatar(file: Pick<File, 'type' | 'size'>) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Photo must be 10 MB or smaller.');
}
export function canManageSite(identity: string, authorized: boolean) { return authorized && identity === 'justin-sports'; }