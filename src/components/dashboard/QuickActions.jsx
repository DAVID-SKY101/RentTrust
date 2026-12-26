import { Building2, CalendarPlus, FilePlus2, Home, ReceiptText, UserPlus } from 'lucide-react'

const actions = [
  { label: 'Add Property', icon: Home },
  { label: 'Add Unit', icon: Building2 },
  { label: 'Invite Tenant', icon: UserPlus },
  { label: 'Create Lease', icon: FilePlus2 },
  { label: 'Record Payment', icon: ReceiptText },
  { label: 'View Reports', icon: CalendarPlus },
]

export default function QuickActions({ onAction }) {
  return (
    <section className="panel quick-panel" id="quick-actions">
      <div className="panel-heading"><div><span className="section-kicker">Shortcuts</span><h2>Quick Actions</h2></div></div>
      <div className="quick-grid">
        {actions.map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => onAction(label)}><Icon size={19} /><span>{label}</span></button>
        ))}
      </div>
    </section>
  )
}
