import { describe, expect, it } from 'vitest';
import { likePattern, peopleSearchSchema, rankPeople, recipientFromInput } from '@/lib/inbox';

describe('new chat people search', () => {
  it('matches a typed name literally, without wildcard injection', () => {
    expect(likePattern('zhen')).toBe('%zhen%');
    expect(likePattern('100%_a')).toBe('%100\\%\\_a%');
  });
  it('lists exact name first, then names starting with the text, then other matches', () => {
    const names = rankPeople([{ name: 'Penang Shuttlers' }, { name: 'Shuttle Lab' }, { name: 'Shuttle' }], 'shuttle').map(p => p.name);
    expect(names).toEqual(['Shuttle', 'Shuttle Lab', 'Penang Shuttlers']);
  });
  it('reads the profile ID from a pasted member or page link only', () => {
    expect(recipientFromInput('https://justin-sports-community.lovable.app/members/lin-yu?tab=feed')).toBe('lin-yu');
    expect(recipientFromInput('/merchants/penang-shuttlers')).toBe('penang-shuttlers');
    expect(recipientFromInput('Lin Yu')).toBe('');
  });
  it('rejects overlong search text', () => {
    expect(peopleSearchSchema.safeParse({ identity: 'justin-sports', query: 'a'.repeat(61) }).success).toBe(false);
  });
});
