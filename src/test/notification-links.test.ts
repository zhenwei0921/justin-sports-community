import { describe, expect, it } from 'vitest';
import { noticeClubId, noticeTarget } from '@/lib/notification-links';

describe('Day 5 notification deep links', () => {
  it('announcement opens the exact topic in the club forum', () => {
    expect(noticeTarget('announcement', 'justin-badminton|0b6f1a8e-2a1c-4f5e-9a51-111111111111', 'x')).toEqual({ to: '/communities/$id', id: 'justin-badminton', tab: 'forum', post: '0b6f1a8e-2a1c-4f5e-9a51-111111111111' });
    expect(noticeClubId('announcement', 'justin-badminton|abc')).toBe('justin-badminton');
  });
  it('join request opens the club Manage tab for admins', () => {
    expect(noticeTarget('join_request', 'kheow-bin', 'u1')).toEqual({ to: '/communities/$id', id: 'kheow-bin', tab: 'manage' });
  });
  it('approved applicant lands in the community; declined applicant on the club page', () => {
    expect(noticeTarget('join_approved', 'kheow-bin', 'kheow-bin')).toEqual({ to: '/communities/$id', id: 'kheow-bin' });
    expect(noticeTarget('join_declined', 'kheow-bin', 'kheow-bin')).toEqual({ to: '/merchants/$id', id: 'kheow-bin' });
  });
  it('Lin Yu AI enquiry opens the Enquiries tab', () => {
    expect(noticeTarget('enquiry', 'thread', 'u1')).toEqual({ to: '/inbox', tab: 'enquiries' });
  });
  it('Store order notifications open the buyer Orders tab for the exact order', () => {
    expect(noticeTarget('store_order', 'JI-ABC1234567', 'justin-sports')).toEqual({ to: '/store/', section: 'orders', id: 'JI-ABC1234567' });
  });
});
