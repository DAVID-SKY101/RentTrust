import { ArrowUpRight, MapPin, Users } from 'lucide-react'

export default function PropertyPortfolio({ properties, onSelect }) {
  return (
    <section className="panel property-panel" id="properties">
      <div className="panel-heading"><div><span className="section-kicker">Portfolio</span><h2>Property Portfolio</h2></div><button className="text-button">View all</button></div>
      {!properties.length && <div className="state-panel">No properties have been registered.</div>}
      <div className="property-grid">
        {properties.map((property) => (
          <button className="property-card" key={property.id} onClick={() => onSelect(property)}>
            <div className="property-image"><img src={property.image} alt="" /><span>{property.status}</span></div>
            <div className="property-card-body">
              <div><h3>{property.name}</h3><p><MapPin size={14} /> {property.location}</p></div>
              <ArrowUpRight size={18} />
            </div>
            <div className="property-meta"><span><Users size={14} /> {property.occupied}/{property.units} occupied</span><b>{Math.round((property.occupied / property.units) * 100)}%</b></div>
            <div className="occupancy-bar"><i style={{ width: `${(property.occupied / property.units) * 100}%` }} /></div>
          </button>
        ))}
      </div>
    </section>
  )
}
