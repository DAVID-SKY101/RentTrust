import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'

export default function RentIntelligence({ data }) {
  return (
    <section className="panel intelligence-panel" id="rent-intelligence">
      <div className="panel-heading"><div><span className="section-kicker">Live status</span><h2>Rent Intelligence</h2></div><button className="text-button">Details</button></div>
      <div className="intelligence-content">
        <div className="donut-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" innerRadius={55} outerRadius={70} paddingAngle={3} stroke="none">
                {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center"><strong>{data.find((item) => item.name === 'Paid')?.value ?? 0}%</strong><span>Paid</span></div>
        </div>
        <div className="rent-status-list">
          {data.map((item) => (
            <div key={item.name}><i style={{ background: item.color }} /><span>{item.name} rent</span><strong>{item.value}%</strong></div>
          ))}
        </div>
      </div>
      <div className="intelligence-note"><span>Live status</span><p>Calculated from the current authorised rent charges.</p></div>
    </section>
  )
}
