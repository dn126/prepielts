import { applyA11y, DEFAULT_A11Y, parseA11y, withExtraTime } from './a11y';

describe('a11y settings', () => {
  it('defaults are sane', () => {
    expect(DEFAULT_A11Y).toMatchObject({ textScale: 100, theme: 'system', extraTime: false, ttsRate: 1 });
  });

  it('keeps valid fields from corrupted storage', () => {
    const s = parseA11y({ textScale: 999, highContrast: true, theme: 'pink', ttsRate: 1.25 });
    expect(s.textScale).toBe(100);
    expect(s.theme).toBe('system');
    expect(s.highContrast).toBe(true);
    expect(s.ttsRate).toBe(1.25);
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
    applyA11y({ ...DEFAULT_A11Y, theme: 'dark', highContrast: true, dyslexiaFont: true, textScale: 150 }, root);
    expect(root.dataset.theme).toBe('dark');
    expect(root.dataset.contrast).toBe('high');
    expect(root.dataset.font).toBe('atkinson');
    expect(root.style.getPropertyValue('--font-scale')).toBe('1.5');
    applyA11y({ ...DEFAULT_A11Y, theme: 'light' }, root);
    expect(root.dataset.contrast).toBeUndefined();
    expect(root.dataset.font).toBeUndefined();
  });
});
