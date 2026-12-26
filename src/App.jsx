import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useState } from 'react'
import DashboardPage from './components/dashboard/DashboardPage'
import Sidebar from './components/dashboard/Sidebar'
import Topbar from './components/dashboard/Topbar'
import ModulePage from './features/module-workspace/ModulePage'
import { moduleConfigs } from './features/module-workspace/moduleConfig'
import { AuthProvider } from './features/auth/AuthProvider'
import ProtectedRoute from './features/auth/ProtectedRoute'
import LoginPage from './features/auth/LoginPage'
import './App.css'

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
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
