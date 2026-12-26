import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function FinancialOverview({ data, summary }) {
  return (
    <section className="panel financial-panel" id="financial-overview">
      <div className="panel-heading">
        <div><span className="section-kicker">Financial health</span><h2>Financial Overview</h2></div>
        <button className="text-button">This month</button>
      </div>
      <div className="chart-summary">
        <div><span>Rent collected</span><strong>{Number(summary?.collected || 0).toLocaleString()}</strong></div>
        <div><span>Outstanding</span><strong>{Number(summary?.outstanding || 0).toLocaleString()}</strong></div>
        <div><span>Expenses</span><strong>{Number(summary?.expenses || 0).toLocaleString()}</strong></div>
      </div>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="collectedGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8d54ff" stopOpacity={0.32}/><stop offset="95%" stopColor="#8d54ff" stopOpacity={0}/></linearGradient>
              <linearGradient id="outstandingGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f1b94a" stopOpacity={0.28}/><stop offset="95%" stopColor="#f1b94a" stopOpacity={0}/></linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
            <XAxis dataKey="month" stroke="#7f8296" tickLine={false} axisLine={false} fontSize={11} />
            <YAxis stroke="#7f8296" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(value) => `${value}M`} />
            <Tooltip contentStyle={{ background: '#17142c', border: '1px solid #332b55', borderRadius: 10 }} />
            <Area type="monotone" dataKey="collected" stroke="#9d67ff" strokeWidth={2.5} fill="url(#collectedGradient)" />
            <Area type="monotone" dataKey="outstanding" stroke="#f1b94a" strokeWidth={2} fill="url(#outstandingGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
