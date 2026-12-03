import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { DashboardLayout } from './components/DashboardLayout'
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages'
import { DashboardOverviewPage } from './pages/DashboardOverviewPage'
import { BucketListPage } from './pages/BucketListPage'
import { ExplorePage } from './pages/ExplorePage'
import { CategoriesPage } from './pages/CategoriesPage'
import { PlannerCalendarPage } from './pages/PlannerCalendarPage'
import { TravelPlannerPage } from './pages/TravelPlannerPage'
import { MemoriesPage } from './pages/MemoriesPage'
import { AchievementsPage } from './pages/AchievementsPage'
import { WishlistPage } from './pages/WishlistPage'
import { SharedListsPage } from './pages/SharedListsPage'
import { SettingsPage } from './pages/SettingsPage'
import { PublicSharedListPage } from './pages/PublicSharedListPage'
import { PublicProfilePage } from './pages/PublicProfilePage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/shared/:shareToken" element={<PublicSharedListPage />} />
            <Route path="/u/:username" element={<PublicProfilePage />} />

            {/* User Dashboard */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardOverviewPage />} />
              <Route path="bucket-list" element={<BucketListPage />} />
              <Route path="explore" element={<ExplorePage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="planner" element={<PlannerCalendarPage />} />
              <Route path="calendar" element={<PlannerCalendarPage />} />
              <Route path="travel" element={<TravelPlannerPage />} />
              <Route path="memories" element={<MemoriesPage />} />
              <Route path="achievements" element={<AchievementsPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="shared" element={<SharedListsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
