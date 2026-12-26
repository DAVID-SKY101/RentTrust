import { Copy, X } from 'lucide-react'
export default function DashboardModal({ modal, property, onClose }) {
  if (!modal || !property) return null
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div><span className="section-kicker">Property detail</span><h2 id="modal-title">{property.name}</h2></div>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="property-detail">
          {property.image && <img src={property.image} alt={property.name} />}
          <p>{property.location}</p>
          <div><span>{property.units} units</span><span>{property.occupied} occupied</span><span>{property.status}</span></div>
          {property.code && <div><span>{property.code}</span><button className="secondary-button" onClick={() => navigator.clipboard.writeText(property.code)}><Copy size={15} />Copy code</button></div>}
        </div>
      </section>
    </div>
  )
}
