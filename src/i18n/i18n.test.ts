import kk from './kk.json';
import ru from './ru.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}
function get(obj: object, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
}

describe('i18n files', () => {
  it('kk and ru have exactly the same keys', () => {
    expect(keys(ru).sort()).toEqual(keys(kk).sort());
  });
  it('no empty strings', () => {
    for (const [name, file] of Object.entries({ kk, ru })) {
      for (const k of keys(file)) expect(String(get(file, k)).trim(), `${name}:${k}`).not.toBe('');
    }
  });
  it('interpolation variables match between languages', () => {
    const vars = (s: string) => [...s.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort();
    for (const k of keys(kk)) {
      expect(vars(String(get(ru, k))), k).toEqual(vars(String(get(kk, k))));
    }
  });
});
