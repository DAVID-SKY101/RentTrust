import { Bell, CalendarDays, Menu, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/authContext'
import { organizationService } from '../../services/supabase/organizationService'
import { propertyService } from '../../services/supabase/propertyService'
import { notificationService } from '../../services/supabase/notificationService'

export default function Topbar({ onMenu }) {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const [query, setQuery] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsError, setNotificationsError] = useState('')
  const date = new Intl.DateTimeFormat('en-NG', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date())

  useEffect(() => {
    const code = query.trim()
    if (!code.startsWith('RentTrust-')) {
      const timer = setTimeout(() => {
        setSearchResults([])
        setSearchError('')
        setSearching(false)
      }, 0)
      return () => clearTimeout(timer)
    }

    let active = true
    const timer = setTimeout(() => {
      setSearching(true)
      setSearchError('')
      Promise.all([
        propertyService.findByCode(code),
        organizationService.findByCode(code),
      ]).then(([property, organization]) => {
        if (!active) return
        setSearchResults([
          ...(property ? [{ label: property.name, meta: `Property · ${property.code}`, path: '/properties' }] : []),
          ...(organization ? [{ label: organization.name, meta: `Organisation · ${organization.code}`, path: '/settings' }] : []),
        ])
      }).catch((error) => {
        if (active) {
          setSearchResults([])
          setSearchError(error.message || 'Code search failed.')
        }
      }).finally(() => {
        if (active) setSearching(false)
      })
    }, 0)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    let active = true
    async function refreshNotifications() {
      try {
        const rows = await notificationService.list()
        if (active) {
          setNotifications(rows)
          setNotificationsError('')
        }
      } catch (error) {
        if (active) setNotificationsError(error.message || 'Notifications could not be loaded.')
      }
    }
    void refreshNotifications()
    const timer = window.setInterval(refreshNotifications, 20000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={21} /></button>
      <div className="search-wrap">
        <Search size={18} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search properties, tenants, reports..." aria-label="Search dashboard" />
        {query && <button className="search-clear" onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}
        {query && (
          <div className="search-results">
            {searchError ? <div className="empty-search">{searchError}</div> : searching ? <div className="empty-search">Searching...</div> : searchResults.length ? searchResults.map((item) => (
              <button key={`${item.path}-${item.label}`} onClick={() => { setQuery(''); navigate(item.path) }}>
                <strong>{item.label}</strong><span>{item.meta}</span>
              </button>
            )) : <div className="empty-search">No matching code</div>}
          </div>
        )}
      </div>
      <div className="topbar-actions">
        <div className="date-chip"><CalendarDays size={17} /><span>{date}</span></div>
        <div className="notification-wrap">
          <button className="icon-button" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications">
            <Bell size={19} /><span className="notification-dot">{notifications.filter((item) => item.status === 'unread').length}</span>
          </button>
          {notificationsOpen && (
            <div className="notification-popover">
              <strong>Notifications</strong>
              {notificationsError && <p>{notificationsError}</p>}
              {!notificationsError && notifications.slice(0, 3).map((item) => <p key={item.id}>{item.title}</p>)}
              {!notificationsError && !notifications.length && <p>No notifications</p>}
              <button onClick={() => { setNotificationsOpen(false); navigate('/notifications') }}>View all alerts</button>
            </div>
          )}
        </div>
        <div className="topbar-profile"><div className="avatar">{(profile?.full_name || user?.email || 'RT').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><strong>{profile?.full_name || user?.email || 'RentTrust user'}</strong><span>{profile?.role || 'Authenticated user'}</span></div></div>
      </div>
    </header>
  )
}
