import { useState } from 'react'
import { demoDashboardData } from '../../data/dashboardData'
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

export default function DashboardPage() {
  const [modal, setModal] = useState(null)
  const [property, setProperty] = useState(null)

  function openAction(action) {
    setProperty(null)
    setModal(action)
  }

  function openProperty(selected) {
    setProperty(selected)
    setModal('property')
  }

  return (
    <>
      <main className="dashboard-content">
          <DashboardHero onAction={openAction} />
          <section className="kpi-grid" aria-label="Key performance indicators">
            {demoDashboardData.kpis.map((item) => <KpiCard item={item} key={item.label} />)}
          </section>
          <div className="dashboard-grid primary-grid">
            <FinancialOverview data={demoDashboardData.income} />
            <RentIntelligence data={demoDashboardData.rentStatus} />
            <RecentAlerts alerts={demoDashboardData.alerts} />
          </div>
          <PropertyPortfolio properties={demoDashboardData.properties} onSelect={openProperty} />
          <div className="dashboard-grid lower-grid">
            <QuickActions onAction={openAction} />
            <UpcomingEvents events={demoDashboardData.events} />
          </div>
      </main>
      <DashboardFooter />
      <DashboardModal modal={modal} property={property} onClose={() => { setModal(null); setProperty(null) }} />
    </>
  )
}
