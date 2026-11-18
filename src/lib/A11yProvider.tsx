import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { applyA11y, loadA11y, saveA11y, type A11ySettings } from './a11y';

interface A11yContextValue {
  settings: A11ySettings;
  update: (patch: Partial<A11ySettings>) => void;
  replace: (s: A11ySettings) => void;
}

const A11yContext = createContext<A11yContextValue | null>(null);

export function A11yProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<A11ySettings>(loadA11y);

  useEffect(() => {
    applyA11y(settings);
    saveA11y(settings);
  }, [settings]);

  // follow OS theme changes while "system" is selected
  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyA11y(settings);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings]);

  const update = useCallback((patch: Partial<A11ySettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const value = useMemo(() => ({ settings, update, replace: setSettings }), [settings, update]);
  return <A11yContext.Provider value={value}>{children}</A11yContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useA11y(): A11yContextValue {
  const ctx = useContext(A11yContext);
  if (!ctx) throw new Error('useA11y must be used inside <A11yProvider>');
  return ctx;
}
