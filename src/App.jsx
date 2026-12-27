import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useState } from 'react'
import Sidebar from './components/dashboard/Sidebar'
import Topbar from './components/dashboard/Topbar'
import { moduleConfigs } from './features/module-workspace/moduleConfig'
import { AuthProvider } from './features/auth/AuthProvider'
import ProtectedRoute from './features/auth/ProtectedRoute'
import './App.css'

const DashboardPage = lazy(() => import('./components/dashboard/DashboardPage'))
const ModulePage = lazy(() => import('./features/module-workspace/ModulePage'))
const LoginPage = lazy(() => import('./features/auth/LoginPage'))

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

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<WorkspaceShell />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                {Object.entries(moduleConfigs).map(([slug, config]) => (
                  <Route key={slug} path={`/${slug}`} element={<ModulePage config={{ ...config, slug }} />} />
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
