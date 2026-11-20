import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { A11yProvider } from '@/lib/A11yProvider';
import { ProfileSync } from '@/components/layout/AccountSync';
import { DataProvider } from '@/data/DataProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Skeleton } from '@/components/ui/Display';
import { ErrorPage, NotFoundPage } from '@/pages/StatusPages';

const UiKitPage = lazy(() => import('@/pages/UiKitPage'));
const InfoPage = lazy(() => import('@/pages/InfoPage'));
const HomePage = lazy(() => import('@/pages/HomePage'));
const GrammarPage = lazy(() => import('@/pages/GrammarPage'));
const CategoryPage = lazy(() => import('@/pages/CategoryPage'));
const LessonPage = lazy(() => import('@/pages/LessonPage'));
const WritingPage = lazy(() => import('@/pages/WritingPage'));
const WritingTaskPage = lazy(() => import('@/pages/WritingTaskPage'));
const ReadingPage = lazy(() => import('@/pages/ReadingPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const HistoryPage = lazy(() => import('@/pages/HistoryPage'));
const PassagePage = lazy(() => import('@/pages/ReadingTestPages').then((m) => ({ default: m.PassagePage })));
const MockTestPage = lazy(() => import('@/pages/ReadingTestPages').then((m) => ({ default: m.MockTestPage })));
const LessonQuizPage = lazy(() => import('@/pages/QuizPage').then((m) => ({ default: m.LessonQuizPage })));
const CategoryQuizPage = lazy(() => import('@/pages/QuizPage').then((m) => ({ default: m.CategoryQuizPage })));
const RandomQuizPage = lazy(() => import('@/pages/QuizPage').then((m) => ({ default: m.RandomQuizPage })));
const EssayWritePage = lazy(() => import('@/pages/EssayPages').then((m) => ({ default: m.EssayWritePage })));
const EssayPage = lazy(() => import('@/pages/EssayPages').then((m) => ({ default: m.EssayPage })));
const EssaysPage = lazy(() => import('@/pages/EssayPages').then((m) => ({ default: m.EssaysPage })));
const SignInPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.SignInPage })));
const SignUpPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.SignUpPage })));
const ResetPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.ResetPage })));
const UpdatePasswordPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.UpdatePasswordPage })));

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
      { path: 'search', element: lazyEl(<SearchPage />) },
      { path: 'favorites', element: lazyEl(<FavoritesPage />) },
      { path: 'reading', element: lazyEl(<ReadingPage />) },
      { path: 'reading/guides/:lessonSlug', element: lazyEl(<LessonPage section="reading" />) },
      { path: 'reading/passages/:slug', element: lazyEl(<PassagePage />) },
      { path: 'reading/mock', element: lazyEl(<MockTestPage />) },
      { path: 'writing', element: lazyEl(<WritingPage />) },
      { path: 'writing/guides/:lessonSlug', element: lazyEl(<LessonPage section="writing" />) },
      { path: 'writing/tasks/:taskId', element: lazyEl(<WritingTaskPage />) },
      { path: 'writing/tasks/:taskId/write', element: lazyEl(<EssayWritePage />) },
      { path: 'writing/essays', element: lazyEl(<EssaysPage />) },
      { path: 'writing/essays/:id', element: lazyEl(<EssayPage />) },
      { path: 'grammar', element: lazyEl(<GrammarPage />) },
      { path: 'grammar/:categorySlug', element: lazyEl(<CategoryPage />) },
      { path: 'grammar/:categorySlug/:lessonSlug', element: lazyEl(<LessonPage section="grammar" />) },
      { path: 'profile', element: lazyEl(<ProfilePage />) },
      { path: 'history', element: lazyEl(<HistoryPage />) },
      { path: 'quiz/lesson/:lessonId', element: lazyEl(<LessonQuizPage />) },
      { path: 'quiz/category/:categoryId', element: lazyEl(<CategoryQuizPage />) },
      { path: 'quiz/random', element: lazyEl(<RandomQuizPage />) },
      { path: 'auth/sign-in', element: lazyEl(<SignInPage />) },
      { path: 'auth/sign-up', element: lazyEl(<SignUpPage />) },
      { path: 'auth/reset', element: lazyEl(<ResetPage />) },
      { path: 'auth/update-password', element: lazyEl(<UpdatePasswordPage />) },
      { path: 'ui-kit', element: lazyEl(<UiKitPage />) },
      { path: 'about', element: lazyEl(<InfoPage topic="about" />) },
      { path: 'privacy', element: lazyEl(<InfoPage topic="privacy" />) },
      { path: 'contact', element: lazyEl(<InfoPage topic="contact" />) },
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
          <ProfileSync />
          <RouterProvider router={router} />
        </A11yProvider>
      </DataProvider>
    </QueryClientProvider>
  );
}
