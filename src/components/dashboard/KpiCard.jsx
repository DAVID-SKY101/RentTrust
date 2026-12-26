import { Building2, KeyRound, Users, WalletCards } from 'lucide-react'

const icons = { building: Building2, key: KeyRound, users: Users, wallet: WalletCards }

export default function KpiCard({ item }) {
  const Icon = icons[item.icon]
  return (
    <article className={`kpi-card tone-${item.tone}`}>
      <div className="kpi-icon"><Icon size={21} /></div>
      <div className="kpi-copy"><span>{item.label}</span><strong>{item.value}</strong><small>{item.change}</small></div>
      <div className="sparkline" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    </article>
  )
}
