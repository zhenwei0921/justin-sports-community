import { useQuery } from '@tanstack/react-query';
import { usePageOverrides } from '@/components/managed-page-editor';
import { findMerchant } from '@/lib/catalog';
import { merchantAvatar } from '@/lib/default-avatar';
import { listMemberClubs } from '@/lib/member-clubs.functions';

/**
 * One rule for a club's picture everywhere it is a small avatar (profile club list and cards, search, chips):
 * the page's own edited picture, then the club's logo / catalogue picture, then the sport's default. Same order as the club's own profile page.
 */
export function useClubAvatar() {
  const overrides = usePageOverrides();
  const { data: memberClubs = [] } = useQuery({ queryKey: ['member-clubs'], queryFn: () => listMemberClubs() });
  return (id: string, fallbackImage?: string | null, sport?: string) =>
    overrides.get(id)?.avatar || memberClubs.find(c => c.id === id)?.logo || findMerchant(id)?.image || fallbackImage || merchantAvatar(sport ?? findMerchant(id)?.sport ?? memberClubs.find(c => c.id === id)?.sport);
}
