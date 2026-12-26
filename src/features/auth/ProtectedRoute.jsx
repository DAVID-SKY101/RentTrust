import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './authContext'

export default function ProtectedRoute() {
  const { ready, user } = useAuth()
  if (!ready) return <div className="auth-loading">Loading your RentTrust session...</div>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
