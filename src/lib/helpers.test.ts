import { safeNext } from '@/data/links';
import { daysUntil, localIsoDate } from './date';

describe('safeNext (redirect after sign-in)', () => {
  it('allows same-site paths', () => {
    expect(safeNext('/favorites')).toBe('/favorites');
    expect(safeNext('/grammar/nouns?x=1')).toBe('/grammar/nouns?x=1');
  });
  it('rejects other sites, missing values and auth loops', () => {
    for (const bad of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/auth/sign-in'])
      expect(safeNext(bad), String(bad)).toBe('/profile');
  });
});

describe('dates', () => {
  const today = new Date(2026, 10, 18); // 18 Nov 2026, local time
  it('localIsoDate', () => expect(localIsoDate(today)).toBe('2026-11-18'));
  it('daysUntil counts calendar days', () => {
    expect(daysUntil('2026-11-18', today)).toBe(0);
    expect(daysUntil('2026-11-19', today)).toBe(1);
    expect(daysUntil('2027-01-01', today)).toBe(44);
    expect(daysUntil('2026-11-01', today)).toBe(-17);
  });
});
