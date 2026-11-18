import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { auth as getAuth, backend, content as getContent, guestRepo, userRepoFor } from './index';
import { migrateGuestData, type MigrationResult } from './migrate';
import type { AuthService, AuthUser, ContentRepo, UserRepo } from './types';

interface DataContextValue {
  backend: 'supabase' | 'demo';
  content: ContentRepo;
  auth: AuthService;
  /** undefined while the session is being restored */
  user: AuthUser | null | undefined;
  repo: UserRepo;
  /** Set after guest data was moved into the account (UI shows a toast once) */
  migrated: MigrationResult | null;
  clearMigrated: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({
  children,
  contentRepo,
  authService,
}: {
  children: ReactNode;
  /** injectable for tests */
  contentRepo?: ContentRepo;
  authService?: AuthService;
}) {
  const qc = useQueryClient();
  const content = useMemo(() => contentRepo ?? getContent(), [contentRepo]);
  const auth = useMemo(() => authService ?? getAuth(), [authService]);
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);
  const [migrated, setMigrated] = useState<MigrationResult | null>(null);

  useEffect(() => {
    let alive = true;
    auth.getUser().then((u) => alive && setUser(u), () => alive && setUser(null));
    const off = auth.onChange((u) => {
      setUser(u);
      qc.invalidateQueries({ queryKey: ['user'] });
    });
    return () => {
      alive = false;
      off();
    };
  }, [auth, qc]);

  // After sign-in / sign-up: move guest data into the account
  useEffect(() => {
    if (!user) return;
    const guest = guestRepo();
    if (guest.isEmpty()) return;
    migrateGuestData(guest, userRepoFor(user))
      .then((r) => {
        setMigrated(r);
        qc.invalidateQueries({ queryKey: ['user'] });
      })
      .catch((e) => console.error('guest data migration failed, will retry next time', e));
  }, [user, qc]);

  const repo = useMemo(() => userRepoFor(user ?? null), [user]);

  const value = useMemo<DataContextValue>(
    () => ({ backend, content, auth, user, repo, migrated, clearMigrated: () => setMigrated(null) }),
    [content, auth, user, repo, migrated],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
