import { describe, expect, it } from 'vitest';
import { checkFields, describeFields, eventFields, visibleFields } from '@/lib/event-fields';

describe('Day 19 sport-specific sign-up details', () => {
  it('asks each sport its own questions', () => {
    expect(eventFields('badminton').map(f => f.key)).toEqual(['court', 'mode', 'partner', 'level', 'supply', 'rental']);
    expect(eventFields('running').map(f => f.key)).toEqual(['pace', 'supply', 'emergency_name', 'emergency_phone', 'waiver']);
    expect(eventFields('taekwondo').map(f => f.key)).toEqual(['belt', 'age_group', 'weight', 'slot']);
    expect(eventFields('tennis').map(f => f.key)).toEqual(['ntrp', 'racket']);
    expect(eventFields('fitness')).toEqual([]);
  });
  it('asks for a doubles partner only when doubles is chosen', () => {
    expect(visibleFields('badminton', { mode: 'singles' }).some(f => f.key === 'partner')).toBe(false);
    expect(visibleFields('badminton', { mode: 'doubles' }).some(f => f.key === 'partner')).toBe(true);
    expect(checkFields('badminton', { mode: 'doubles', level: 'beginner' })).toMatchObject({ ok: false, field: { key: 'partner' } });
    expect(checkFields('badminton', { mode: 'singles', level: 'beginner', partner: 'own' })).toEqual({ ok: true, values: { mode: 'singles', level: 'beginner' } });
  });
  it('requires a pace group, an emergency contact and the waiver for runs and rides', () => {
    const full = { pace: '530', emergency_name: 'Mei', emergency_phone: '+60 12-345 6789', waiver: 'yes' };
    expect(checkFields('running', full)).toEqual({ ok: true, values: full });
    expect(checkFields('running', { ...full, waiver: '' })).toMatchObject({ ok: false, field: { key: 'waiver' } });
    expect(checkFields('cycling', { ...full, pace: '25', emergency_phone: 'abc' })).toMatchObject({ ok: false, field: { key: 'emergency_phone' } });
    expect(checkFields('running', { ...full, pace: '999' })).toMatchObject({ ok: false, field: { key: 'pace' } });
  });
  it('drops answers that do not belong to the sport', () => {
    expect(checkFields('fitness', { belt: 'black', anything: 'x' })).toEqual({ ok: true, values: {} });
    expect(checkFields('taekwondo', { belt: 'black', age_group: '18+', pace: '500' })).toEqual({ ok: true, values: { belt: 'black', age_group: '18+' } });
  });
  it('shows saved answers to the host with readable labels', () => {
    expect(describeFields('taekwondo', { belt: 'black', age_group: '18+' }, false)).toEqual([{ key: 'belt', label: 'Current belt', value: 'Black' }, { key: 'age_group', label: 'Age group', value: '18+' }]);
    expect(describeFields('running', { pace: '530', waiver: 'yes' }, true)).toEqual([{ key: 'pace', label: '配速分组', value: '5:30 /公里' }]);
  });
});
