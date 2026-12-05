import type { Merchant } from './catalog';
import type { MemberClub } from './member-clubs';
export function clubMerchant(club: MemberClub): Merchant & { cover?: string } {
  return { id: club.id, name: club.name, kind: club.kind, sport: club.sport, region: club.region as Merchant['region'], bio: club.bio, address: club.address, hours: club.hours, image: club.logo, ...(club.cover ? { cover: club.cover } : {}), followers: 0 };
}
export function merchantTabs(counts: { feed: number; events: number; products: number; programmes: number }) {
  return [counts.feed ? 'Feed' : '', counts.events ? 'Events' : '', counts.products ? 'Products' : '', counts.programmes ? 'Programmes' : ''].filter(Boolean);
}
/** Only the identity that created a page manages it, and only while that identity is in use; other identities of the same account and platform admins do not. */
export function ownsClubProfile(club: Pick<MemberClub, 'ownerId' | 'ownerKey'>, userId: string | undefined, actor: string | undefined) {
  return !!userId && club.ownerId === userId && (club.ownerKey || club.ownerId) === actor;
}
