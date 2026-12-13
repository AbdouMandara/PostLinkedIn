import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { PageLoader } from '../components/PageLoader'
import { AppLayout } from '../layouts/AppLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { RedirectIfAuth, RequireAuth } from './guards'

/* Pages en lazy : chaque route n'est chargée que lors de sa première visite. */
const LandingPage = lazy(() => import('../pages/LandingPage'))
const JoinPage = lazy(() => import('../pages/JoinPage'))
const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const CreatePostPage = lazy(() => import('../pages/CreatePostPage'))
const HistoryPage = lazy(() => import('../pages/HistoryPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))

/**
 * Arbre de routes.
 *
 *   /               public      LandingPage
 *   /join           public      JoinPage          (redirige vers /app si connecté)
 *   /app            privé       DashboardPage
 *   /app/create     privé       CreatePostPage
 *   /app/history    privé       HistoryPage
 *   *               404         NotFoundPage
 *
 * Les routes privées passent par `RequireAuth`, qui rafraîchit le cookie
 * httpOnly au premier accès puis dirige les visiteurs anonymes vers /join.
 */
export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />

          <Route element={<RedirectIfAuth />}>
            <Route path="/join" element={<JoinPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="create" element={<CreatePostPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
