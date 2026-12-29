import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useState } from 'react'
import Sidebar from './components/dashboard/Sidebar'
import Topbar from './components/dashboard/Topbar'
import { moduleConfigs } from './features/module-workspace/moduleConfig'
import { AuthProvider } from './features/auth/AuthProvider'
import ProtectedRoute from './features/auth/ProtectedRoute'
import { useAuth } from './features/auth/authContext'
import { hasSupabaseConfiguration } from './lib/supabase'
import './App.css'

const DashboardPage = lazy(() => import('./components/dashboard/DashboardPage'))
const ModulePage = lazy(() => import('./features/module-workspace/ModulePage'))
const LoginPage = lazy(() => import('./features/auth/LoginPage'))
const TenantPortal = lazy(() => import('./features/tenants/TenantPortal'))
const TenantApprovalsPage = lazy(() => import('./features/tenants/TenantApprovalsPage'))

function RouteFallback() {
  return <div className="route-loading" aria-label="Loading page">Loading...</div>
}

function WorkspaceShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return (
    <div className="dashboard-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <Outlet />
      </div>
    </div>
  )
}

function DashboardRouter() {
  const { profile, profileError, ready, user } = useAuth()
  if (!ready || (user && !profile && !profileError)) {
    return <div className="auth-loading">Loading your RentTrust workspace...</div>
  }
  if (profileError) return <div className="state-panel error">{profileError}</div>
  return profile?.role === 'tenant' ? <TenantPortal /> : <DashboardPage />
}

function RoleModulePage({ config }) {
  const { profile } = useAuth()
  if (profile?.role === 'tenant' && config.slug !== 'notifications') {
    return <Navigate to="/dashboard" replace />
  }
  return <ModulePage config={config} />
}

function LandlordApprovalsRoute() {
  const { profile } = useAuth()
  if (profile?.role !== 'landlord') return <Navigate to="/dashboard" replace />
  return <TenantApprovalsPage />
}

function App() {
  if (!hasSupabaseConfiguration) {
    return (
      <main className="startup-page">
        <section className="startup-card">
          <span className="section-kicker">RentTrust setup</span>
          <h1>Connect your Supabase project</h1>
          <p>This build does not contain valid Supabase settings, so sign in and data access are unavailable.</p>
          <ol>
            <li>Set <code>VITE_SUPABASE_URL</code> to your project URL.</li>
            <li>Set <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to the project publishable key.</li>
            <li>Build again and redeploy the new <code>dist</code> folder.</li>
          </ol>
          <p className="startup-note">These values are read during the build. Adding them after deployment requires a new build.</p>
        </section>
      </main>
    )
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<WorkspaceShell />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardRouter />} />
                <Route path="/tenant-approvals" element={<LandlordApprovalsRoute />} />
                {Object.entries(moduleConfigs).map(([slug, config]) => (
                  <Route key={slug} path={`/${slug}`} element={<RoleModulePage config={{ ...config, slug }} />} />
                ))}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
