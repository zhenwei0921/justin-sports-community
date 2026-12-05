import type { Merchant } from './catalog';
import type { MemberClub } from './member-clubs';
export function clubMerchant(club: MemberClub): Merchant & { cover?: string } {
  return { id: club.id, name: club.name, kind: club.kind, sport: club.sport, region: club.region as Merchant['region'], bio: club.bio, address: club.address, hours: club.hours, image: club.logo, ...(club.cover ? { cover: club.cover } : {}), followers: 0 };
}
export function merchantTabs(counts: { feed: number; events: number; products: number; programmes: number }) {
  return [counts.feed ? 'Feed' : '', counts.events ? 'Events' : '', counts.products ? 'Products' : '', counts.programmes ? 'Programmes' : ''].filter(Boolean);
}
/** The account that owns a page manages it under any of its identities; nobody else does, platform admins included. */
export function ownsClubProfile(club: Pick<MemberClub, 'ownerId' | 'ownerKey'>, userId: string | undefined) {
  return !!userId && club.ownerId === userId;
}
