import { X } from 'lucide-react'
import PropertyImageManager from './PropertyImageManager'

export default function DashboardModal({ modal, property, onClose }) {
  if (!modal) return null
  const isProperty = modal === 'Add Property'
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div><span className="section-kicker">{property ? 'Property detail' : 'Demo action'}</span><h2 id="modal-title">{property ? property.name : modal}</h2></div>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {property ? (
          <div className="property-detail">
            <img src={property.image} alt={property.name} />
            <p>{property.location}</p>
            <div><span>{property.units} units</span><span>{property.occupied} occupied</span><span>{property.status}</span></div>
          </div>
        ) : isProperty ? (
          <div>
            <p className="modal-intro">Prepare a property record and cover photo. This demo does not upload to a database.</p>
            <PropertyImageManager />
          </div>
        ) : (
          <div className="placeholder-action">
            <p>This action is a temporary interface placeholder. Live Supabase operations will be connected in the next development stage.</p>
            <button className="primary-button" onClick={onClose}>Got it</button>
          </div>
        )}
      </section>
    </div>
  )
}
