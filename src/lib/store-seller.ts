import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { listMemberClubs } from '@/lib/member-clubs.functions';
import type { MemberClub } from '@/lib/member-clubs';

/** Shared seller-name directory used by every Store surface. */
export function useStoreSellerDirectory() {
  const loadClubs = useServerFn(listMemberClubs);
  const query = useQuery({ queryKey: ['member-clubs'], queryFn: () => loadClubs(), staleTime: 60_000 });
  return query.data ?? [];
}

function normalizedName(value: string) {
  return value.replace(/\\s+/g, ' ').trim();
}

/** Resolve persisted seller identities to the canonical name from the Community club record. */
export function resolveStoreSellerName(sellerKey: string, clubs: MemberClub[]) {
  const key = normalizedName(sellerKey);
  if (!key) return '';

  // Current member-created club IDs are stable IDs such as club-justin-pickleball-club-d82bc785.
  if (/^club-/i.test(key)) {
    const exact = clubs.find(club => club.id.toLowerCase() === key.toLowerCase());
    if (exact) return exact.name;

    const slug = key.replace(/^club-/i, '').replace(/-[a-f0-9]{6,}$/i, '');
    const bySlug = clubs.find(club =>
      club.id.toLowerCase().replace(/^club-/i, '').replace(/-[a-f0-9]{6,}$/i, '') === slug.toLowerCase()
    );
    if (bySlug) return bySlug.name;
    return slug.replace(/-/g, ' ').replace(/\\b\\w/g, letter => letter.toUpperCase());
  }

  // Backward compatibility for already-published records using the older identity format.
  const legacy = key.match(/^club\\s*-\\s*(.*?)\\s*-\\s*([a-f0-9]{6,})$/i);
  if (legacy) {
    const wanted = normalizedName(legacy[1] ?? '').toLowerCase();
    const matched = clubs.find(club => normalizedName(club.name).toLowerCase() === wanted);
    return matched?.name ?? normalizedName(legacy[1] ?? '');
  }

  // Never display opaque IDs or their hash suffixes as public seller names.
  if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(key)) return '';
  if (/^[a-z]+\\s*[-_:]\\s*[0-9a-f-]{6,}$/i.test(key)) return '';
  return key;
}

/** The seller's own avatar from its Community club record (same match rules as the seller name). */
export function resolveStoreSellerAvatar(sellerKey: string, clubs: MemberClub[]) {
  const key = normalizedName(sellerKey).toLowerCase();
  if (!key) return '';
  const slugOf = (id: string) => id.toLowerCase().replace(/^club-/, '').replace(/-[a-f0-9]{6,}$/, '');
  const club = clubs.find(c => c.id.toLowerCase() === key) ?? (key.startsWith('club-') ? clubs.find(c => slugOf(c.id) === slugOf(key)) : undefined);
  return club?.logo ?? '';
}
