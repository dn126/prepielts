/* eslint-disable react-refresh/only-export-components -- test helpers are never hot-reloaded */
import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { readContentFiles } from '../../scripts/content-files';
import { buildContent } from '@/content/bundle';
import { LocalContentRepo } from '@/data/content-local';
import { DataProvider } from '@/data/DataProvider';
import { A11yProvider } from '@/lib/A11yProvider';

let rows: ReturnType<typeof buildContent>['rows'] | null = null;
/** Real content from content/ (read once per test file). */
export function contentRows() {
  rows ??= buildContent(readContentFiles()).rows;
  return rows;
}

export function Providers({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <DataProvider contentRepo={new LocalContentRepo(contentRows())}>
        <A11yProvider>{children}</A11yProvider>
      </DataProvider>
    </QueryClientProvider>
  );
}

export function renderWithData(ui: ReactNode) {
  return render(<Providers>{ui}</Providers>);
}

export function renderRoute(routes: RouteObject[], path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { router, ...render(<Providers><RouterProvider router={router} /></Providers>) };
}
