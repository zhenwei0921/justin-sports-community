import { describe, it, expect } from 'vitest';
import { aiTextSchema, isTeamQuestion } from '@/lib/lin-yu-ai';
describe('Lin Yu enquiries', () => {
  it('routes partnership questions to the team', () => expect(isTeamQuestion('Can we arrange a partnership?')).toBe(true));
  it('routes Chinese collaboration questions to the team', () => expect(isTeamQuestion('想合作举办活动')).toBe(true));
  it('does not route ordinary sports questions', () => expect(isTeamQuestion('How do I start badminton?')).toBe(false));
  it('rejects empty messages', () => expect(aiTextSchema.safeParse('  ').success).toBe(false));
});