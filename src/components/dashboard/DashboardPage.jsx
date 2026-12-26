import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardHero from './DashboardHero'
import KpiCard from './KpiCard'
import FinancialOverview from './FinancialOverview'
import RentIntelligence from './RentIntelligence'
import RecentAlerts from './RecentAlerts'
import PropertyPortfolio from './PropertyPortfolio'
import QuickActions from './QuickActions'
import UpcomingEvents from './UpcomingEvents'
import DashboardModal from './DashboardModal'
import DashboardFooter from './DashboardFooter'
import { dashboardService } from '../../services/supabase/dashboardService'
import { useAuth } from '../../features/auth/authContext'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { profile, user } = useAuth()
  const [modal, setModal] = useState(null)
  const [property, setProperty] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    dashboardService.load().then((result) => {
      if (live) {
        setDashboard(result)
        setLoading(false)
      }
    }).catch((loadError) => {
      if (live) {
        setError(loadError.message || 'Dashboard data could not be loaded.')
        setLoading(false)
      }
    })
    return () => { live = false }
  }, [])

  function openAction(action) {
    const routes = {
      'add property': '/properties',
      'add unit': '/buildings-units',
      'invite tenant': '/tenants',
      'create lease': '/leases',
      'record payment': '/payments',
      'view reports': '/reports',
    }
    navigate(routes[String(action).toLowerCase()] ?? '/properties')
  }

  function openProperty(selected) {
    setProperty(selected)
    setModal('property')
  }

  return (
    <>
      <main className="dashboard-content">
          <DashboardHero onAction={openAction} name={profile?.full_name || user?.email || 'RentTrust user'} />
          {loading && <div className="state-panel">Loading live dashboard...</div>}
          {error && <div className="state-panel error">{error}</div>}
          {!loading && !error && dashboard && <>
          <section className="kpi-grid" aria-label="Key performance indicators">
            {dashboard.kpis.map((item) => <KpiCard item={item} key={item.label} />)}
          </section>
          <div className="dashboard-grid primary-grid">
            <FinancialOverview data={dashboard.income} summary={dashboard.financialSummary} />
            <RentIntelligence data={dashboard.rentStatus} />
            <RecentAlerts alerts={dashboard.alerts} />
          </div>
          <PropertyPortfolio properties={dashboard.properties} onSelect={openProperty} />
          <div className="dashboard-grid lower-grid">
            <QuickActions onAction={openAction} />
            <UpcomingEvents events={dashboard.events} />
          </div>
          </>}
      </main>
      <DashboardFooter />
      <DashboardModal modal={modal} property={property} onClose={() => { setModal(null); setProperty(null) }} />
    </>
  )
}
