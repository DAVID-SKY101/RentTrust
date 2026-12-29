import {
  Bell, Building2, CircleDollarSign, FileText, LayoutDashboard, BadgeCheck,
  LifeBuoy, LogOut, Settings, Sparkles, Users, WalletCards, Wrench,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/authContext'
import logo from '../../assets/renttrust-logo.png'

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Properties', icon: Building2, to: '/properties' },
  { label: 'Buildings & Units', icon: Building2, to: '/buildings-units' },
  { label: 'Tenants', icon: Users, to: '/tenants' },
  { label: 'Tenant approvals', icon: BadgeCheck, to: '/tenant-approvals' },
  { label: 'Manager Invitations', icon: Users, to: '/manager-invitations' },
  { label: 'Leases', icon: FileText, to: '/leases' },
  { label: 'Rent Management', icon: WalletCards, to: '/rent-management' },
  { label: 'Payments', icon: CircleDollarSign, to: '/payments' },
  { label: 'Rent Intelligence', icon: Sparkles, to: '/rent-intelligence' },
  { label: 'Notifications', icon: Bell, to: '/notifications' },
  { label: 'Finances', icon: CircleDollarSign, to: '/finances' },
  { label: 'Maintenance', icon: Wrench, to: '/maintenance' },
  { label: 'Documents', icon: FileText, to: '/documents' },
  { label: 'Reports', icon: LifeBuoy, to: '/reports' },
]

const tenantNavItems = [
  { label: 'Rent & payments', icon: WalletCards, to: '/dashboard' },
  { label: 'Notifications', icon: Bell, to: '/notifications' },
]

export default function Sidebar({ open, onClose }) {
  const { user, profile, signOut } = useAuth()
  const name = profile?.full_name || user?.email || 'RentTrust user'
  const visibleNavItems = profile?.role === 'tenant' ? tenantNavItems : navItems
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  return (
    <>
      <button className={`sidebar-backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-label="Close navigation" />
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-brand">
          <img src={logo} alt="RentTrust" />
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu">×</button>
        </div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="sidebar-label">Workspace</span>
          {visibleNavItems.map(({ label, icon: Icon, to }) => (
            <NavLink
              key={label}
              className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
              to={to}
              onClick={onClose}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
          {profile?.role !== 'tenant' && <><span className="sidebar-label">Account</span>
            <NavLink className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'} to="/settings" onClick={onClose}><Settings size={18} /><span>Settings</span></NavLink></>}
        </nav>
        <div className="sidebar-profile">
          <div className="avatar">{initials}</div>
          <div><strong>{name}</strong><span>{profile?.role || 'Authenticated user'}</span></div>
          <button aria-label="Log out" onClick={() => signOut()}><LogOut size={17} /></button>
        </div>
      </aside>
    </>
  )
}
