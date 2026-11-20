import { applyA11y, DEFAULT_A11Y, parseA11y, withExtraTime } from './a11y';

describe('a11y settings', () => {
  it('defaults are sane', () => {
    expect(DEFAULT_A11Y).toMatchObject({ textScale: 100, extraTime: false, ttsRate: 1 });
  });

  it('keeps valid fields from corrupted storage', () => {
    const s = parseA11y({ textScale: 999, reduceMotion: true, theme: 'dark', ttsRate: 1.25 });
    expect(s.textScale).toBe(100);
    expect(s.reduceMotion).toBe(true);
    expect(s.ttsRate).toBe(1.25);
    expect(s).not.toHaveProperty('theme');
  });

  it('handles non-objects', () => {
    expect(parseA11y(null)).toEqual(DEFAULT_A11Y);
    expect(parseA11y('x')).toEqual(DEFAULT_A11Y);
  });

  it('+25 % time', () => {
    expect(withExtraTime(60 * 60, { extraTime: true })).toBe(75 * 60);
    expect(withExtraTime(20 * 60, { extraTime: true })).toBe(25 * 60);
    expect(withExtraTime(40 * 60, { extraTime: false })).toBe(40 * 60);
  });

  it('applies attributes to <html>', () => {
    const root = document.createElement('html');
    applyA11y({ ...DEFAULT_A11Y, dyslexiaFont: true, reduceMotion: true, textScale: 150 }, root);
    expect(root.dataset.font).toBe('atkinson');
    expect(root.dataset.motion).toBe('reduce');
    expect(root.style.getPropertyValue('--font-scale')).toBe('1.5');
    applyA11y(DEFAULT_A11Y, root);
    expect(root.dataset.font).toBeUndefined();
    expect(root.dataset.motion).toBeUndefined();
  });
});
