import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { A11yProvider } from '@/lib/A11yProvider';
import { DataProvider } from '@/data/DataProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Skeleton } from '@/components/ui/Display';
import { ErrorPage, NotFoundPage, Placeholder } from '@/pages/StatusPages';

const UiKitPage = lazy(() => import('@/pages/UiKitPage'));
const HomePage = lazy(() => import('@/pages/HomePage'));
const GrammarPage = lazy(() => import('@/pages/GrammarPage'));
const CategoryPage = lazy(() => import('@/pages/CategoryPage'));
const LessonPage = lazy(() => import('@/pages/LessonPage'));
const WritingPage = lazy(() => import('@/pages/WritingPage'));
const WritingTaskPage = lazy(() => import('@/pages/WritingTaskPage'));
const ReadingPage = lazy(() => import('@/pages/ReadingPage'));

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
      { index: true, element: lazyEl(<HomePage />) },
      { path: 'search', element: <Placeholder titleKey="placeholder.search" back /> },
      { path: 'favorites', element: <Placeholder titleKey="placeholder.favorites" back /> },
      { path: 'reading', element: lazyEl(<ReadingPage />) },
      { path: 'reading/guides/:lessonSlug', element: lazyEl(<LessonPage section="reading" />) },
      { path: 'reading/passages/:slug', element: <Placeholder titleKey="placeholder.passage" back /> },
      { path: 'reading/mock', element: <Placeholder titleKey="placeholder.mock" back /> },
      { path: 'writing', element: lazyEl(<WritingPage />) },
      { path: 'writing/guides/:lessonSlug', element: lazyEl(<LessonPage section="writing" />) },
      { path: 'writing/tasks/:taskId', element: lazyEl(<WritingTaskPage />) },
      { path: 'writing/tasks/:taskId/write', element: <Placeholder titleKey="task.write" back /> },
      { path: 'grammar', element: lazyEl(<GrammarPage />) },
      { path: 'grammar/:categorySlug', element: lazyEl(<CategoryPage />) },
      { path: 'grammar/:categorySlug/:lessonSlug', element: lazyEl(<LessonPage section="grammar" />) },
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
