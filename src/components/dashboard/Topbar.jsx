import { Bell, CalendarDays, Menu, Search, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/authContext'
import { searchItems } from '../../data/dashboardData'

export default function Topbar({ onMenu }) {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const [query, setQuery] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const filtered = query ? searchItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())) : []
  const date = new Intl.DateTimeFormat('en-NG', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date())

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={21} /></button>
      <div className="search-wrap">
        <Search size={18} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search properties, tenants, reports..." aria-label="Search dashboard" />
        {query && <button className="search-clear" onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}
        {query && (
          <div className="search-results">
            {filtered.length ? filtered.map((item) => (
              <button key={item.label} onClick={() => { setQuery(''); navigate('/properties') }}>
                <strong>{item.label}</strong><span>{item.meta}</span>
              </button>
            )) : <div className="empty-search">No matching records</div>}
          </div>
        )}
      </div>
      <div className="topbar-actions">
        <div className="date-chip"><CalendarDays size={17} /><span>{date}</span></div>
        <div className="notification-wrap">
          <button className="icon-button" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications">
            <Bell size={19} /><span className="notification-dot">3</span>
          </button>
          {notificationsOpen && (
            <div className="notification-popover">
              <strong>Notifications</strong>
              <p>Rent overdue for Mr. Adeyemi</p>
              <p>Lease expires for Lola Martins</p>
              <button onClick={() => { setNotificationsOpen(false); navigate('/notifications') }}>View all alerts</button>
            </div>
          )}
        </div>
        <div className="topbar-profile"><div className="avatar">{(profile?.full_name || user?.email || 'RT').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><strong>{profile?.full_name || user?.email || 'RentTrust user'}</strong><span>{profile?.role || 'Authenticated user'}</span></div></div>
      </div>
    </header>
  )
}
