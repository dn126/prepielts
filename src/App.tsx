import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { A11yProvider } from '@/lib/A11yProvider';
import { DataProvider } from '@/data/DataProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Skeleton } from '@/components/ui/Display';
import { ErrorPage, NotFoundPage, Placeholder } from '@/pages/StatusPages';

const UiKitPage = lazy(() => import('@/pages/UiKitPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false, networkMode: 'offlineFirst' },
  },
});

const lazyEl = (el: React.ReactNode) => <Suspense fallback={<Skeleton lines={6} />}>{el}</Suspense>;

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Placeholder titleKey="placeholder.home" /> },
      { path: 'search', element: <Placeholder titleKey="placeholder.search" back /> },
      { path: 'favorites', element: <Placeholder titleKey="placeholder.favorites" back /> },
      { path: 'reading/*', element: <Placeholder titleKey="placeholder.reading" /> },
      { path: 'writing/*', element: <Placeholder titleKey="placeholder.writing" /> },
      { path: 'grammar/*', element: <Placeholder titleKey="placeholder.grammar" /> },
      { path: 'profile/*', element: <Placeholder titleKey="placeholder.profile" /> },
      { path: 'ui-kit', element: lazyEl(<UiKitPage />) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DataProvider>
        <A11yProvider>
          <RouterProvider router={router} />
        </A11yProvider>
      </DataProvider>
    </QueryClientProvider>
  );
}
