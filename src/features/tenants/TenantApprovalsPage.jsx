import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Clock3, X } from 'lucide-react'
import { organizationService } from '../../services/supabase/organizationService'
import { propertyService } from '../../services/supabase/propertyService'
import { unitService } from '../../services/supabase/unitService'
import { useAuth } from '../auth/authContext'

function today() {
  return new Date().toISOString().slice(0, 10)
}

export default function TenantApprovalsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [organizations, setOrganizations] = useState([])
  const [properties, setProperties] = useState([])
  const [units, setUnits] = useState([])
  const [choices, setChoices] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [pending, ownedProperties, ownedUnits, availableOrganizations] = await Promise.all([
        organizationService.listPendingTenantRequests(),
        propertyService.list(),
        unitService.list(),
        organizationService.list(),
      ])
      setRequests(pending)
      setProperties(ownedProperties)
      setUnits(ownedUnits)
      setOrganizations(availableOrganizations.filter((organization) => organization.owner_id === user?.id))
    } catch (loadError) {
      setError(loadError.message || 'Tenant requests could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => { void load() }, [load])

  const unitsByProperty = useMemo(() => units.reduce((result, unit) => {
    result[unit.property_id] = [...(result[unit.property_id] ?? []), unit]
    return result
  }, {}), [units])

  function updateChoice(memberId, key, value) {
    setChoices((current) => ({
      ...current,
      [memberId]: {
        startDate: today(), termMonths: '12', ...current[memberId],
        [key]: value,
        ...(key === 'propertyId' ? { unitId: '' } : {}),
      },
    }))
  }

  async function approve(request) {
    const choice = choices[request.member_id] ?? { startDate: today(), termMonths: '12' }
    if (!choice.propertyId || !choice.unitId) {
      setError('Choose a property and unit before approving this tenant.')
      return
    }
    setBusyId(request.member_id)
    setError('')
    setMessage('')
    try {
      await organizationService.approveTenant(
        request.member_id,
        choice.propertyId,
        choice.unitId,
        choice.startDate || today(),
        choice.termMonths,
      )
      setMessage(`${request.full_name || request.email} is approved. Their first rent charge is now available.`)
      await load()
    } catch (approvalError) {
      setError(approvalError.message || 'The tenant could not be approved.')
    } finally {
      setBusyId('')
    }
  }

  async function reject(request) {
    setBusyId(request.member_id)
    setError('')
    setMessage('')
    try {
      await organizationService.rejectTenant(request.member_id)
      setMessage('Tenant request declined.')
      await load()
    } catch (rejectError) {
      setError(rejectError.message || 'The tenant request could not be declined.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <main className="workspace-content">
      <div className="workspace-heading">
        <div>
          <span className="section-kicker">Tenant onboarding</span>
          <h1>Tenant approvals</h1>
          <p>Share a landlord invitation code, review requests, and assign an approved tenant to a unit.</p>
        </div>
        <button className="secondary-button" onClick={() => { setLoading(true); void load() }}>Refresh requests</button>
      </div>
      <section className="tenant-invite-code-grid">
        {organizations.length ? organizations.map((organization) => <article className="tenant-invite-code-card" key={organization.id}><div><span>{organization.name}</span><strong>{organization.code}</strong></div><button className="secondary-button" onClick={async () => { try { await navigator.clipboard.writeText(organization.code); setMessage('Landlord invitation code copied.') } catch { setMessage(`Landlord invitation code: ${organization.code}`) } }}>Copy code</button></article>) : <p className="tenant-request-note">Create an organisation in Settings to get your unique landlord invitation code.</p>}
      </section>
      {message && <div className="feedback-banner">{message}</div>}
      {error && <div className="form-error">{error}</div>}
      {loading ? <div className="state-panel">Loading tenant requests...</div> : requests.length === 0 ? (
        <div className="state-panel"><Clock3 size={26} /><strong>No pending tenant requests</strong><span>Share your landlord invitation code with the tenant you want to add.</span></div>
      ) : (
        <section className="tenant-request-list">
          {requests.map((request) => {
            const choice = choices[request.member_id] ?? { startDate: today(), termMonths: '12' }
            const availableUnits = unitsByProperty[choice.propertyId] ?? []
            return (
              <article className="tenant-request-card" key={request.member_id}>
                <div className="tenant-request-summary">
                  <div className="avatar">{(request.full_name || request.email || 'T').slice(0, 1).toUpperCase()}</div>
                  <div><h2>{request.full_name || 'New tenant'}</h2><p>{request.email} · {request.organization_name}</p></div>
                  <span className="status-pill pending">Needs approval</span>
                </div>
                <div className="tenant-request-fields">
                  <label>Property
                    <select value={choice.propertyId ?? ''} onChange={(event) => updateChoice(request.member_id, 'propertyId', event.target.value)}>
                      <option value="">Choose property</option>
                      {properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
                    </select>
                  </label>
                  <label>Unit
                    <select value={choice.unitId ?? ''} onChange={(event) => updateChoice(request.member_id, 'unitId', event.target.value)}>
                      <option value="">Choose unit</option>
                      {availableUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.unit_number} · {Number(unit.rent_amount).toLocaleString()} NGN / {unit.rent_frequency}</option>)}
                    </select>
                  </label>
                  <label>Lease starts
                    <input type="date" value={choice.startDate ?? today()} onChange={(event) => updateChoice(request.member_id, 'startDate', event.target.value)} />
                  </label>
                  <label>Lease term
                    <select value={choice.termMonths ?? '12'} onChange={(event) => updateChoice(request.member_id, 'termMonths', event.target.value)}>
                      <option value="6">6 months</option><option value="12">12 months</option><option value="24">24 months</option>
                    </select>
                  </label>
                </div>
                <p className="tenant-request-note">Approving creates an active lease at the unit’s saved rent and makes its first rent charge visible to the tenant.</p>
                <div className="form-actions">
                  <button className="secondary-button" onClick={() => reject(request)} disabled={busyId === request.member_id}><X size={15} />Decline</button>
                  <button className="primary-button" onClick={() => approve(request)} disabled={busyId === request.member_id}><Check size={15} />{busyId === request.member_id ? 'Saving...' : 'Approve tenant'}</button>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}
