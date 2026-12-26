import { AlertTriangle, CheckCircle2, Clock3 } from 'lucide-react'

const icons = { danger: AlertTriangle, warning: Clock3, success: CheckCircle2 }

export default function RecentAlerts({ alerts }) {
  return (
    <section className="panel alerts-panel" id="alerts">
      <div className="panel-heading"><div><span className="section-kicker">Needs attention</span><h2>Recent Alerts</h2></div><button className="text-button">View all</button></div>
      {!alerts.length && <div className="state-panel">No current alerts.</div>}
      <div className="alerts-list">
        {alerts.map((alert) => {
          const Icon = icons[alert.type]
          return <article key={alert.title} className={`alert-item ${alert.type}`}><div className="alert-icon"><Icon size={18} /></div><div><strong>{alert.title}</strong><span>{alert.detail}</span><small>{alert.time}</small></div></article>
        })}
      </div>
    </section>
  )
}
