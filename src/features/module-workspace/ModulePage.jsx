import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Check, ChevronLeft, ChevronRight, Copy, Eye, FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { realDataService } from './realDataService'
import { useAuth } from '../auth/authContext'

const PAGE_SIZE = 5

function initialValues(fields) {
  return fields.reduce((result, field) => ({ ...result, [field.name]: '' }), {})
}

function formatValue(value) {
  if (value === '' || value == null) return '—'
  if (typeof value === 'number') return value.toLocaleString()
  return String(value)
}

export default function ModulePage({ config }) {
  const isSupabase = config.dataSource === 'supabase'
  const { profile } = useAuth()
  const readOnly = config.readOnly || (isSupabase && profile?.role === 'tenant')
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [secondaryOpen, setSecondaryOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [secondarySelected, setSecondarySelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [values, setValues] = useState(initialValues(config.fields))
  const [secondaryValues, setSecondaryValues] = useState(initialValues(config.secondaryFields ?? []))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [photoPreviews, setPhotoPreviews] = useState([])
  const [formFiles, setFormFiles] = useState([])

  useEffect(() => {
    let live = true
    const load = realDataService.list(config.slug)
    load.then((result) => {
      if (live) {
        setRecords(result)
        setLoading(false)
      }
    }).catch((loadError) => {
      if (live) {
        setError(loadError.message || 'Records could not be loaded.')
        setLoading(false)
      }
    })
    return () => { live = false }
  }, [config.slug, config.records, isSupabase])

  const filtered = useMemo(() => records.filter((record) => {
    const matchesQuery = !query || config.columns.some((column) => String(record[column] ?? '').toLowerCase().includes(query.toLowerCase()))
    const matchesFilters = Object.entries(filters).every(([key, value]) => !value || String(record[key] ?? '').toLowerCase() === value.toLowerCase())
    return matchesQuery && matchesFilters
  }), [records, query, filters, config.columns])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const summaryRows = useMemo(() => {
    if (!isSupabase) return config.summaries
    if (config.slug === 'properties') {
      return [
        ['Portfolio', `${records.length} properties`],
        ['Buildings', `${records.reduce((total, row) => total + Number(row.buildings || 0), 0)} buildings`],
        ['Active', `${records.filter((row) => row.status === 'active').length} properties`],
        ['Images', `${records.reduce((total, row) => total + (row.photos ? row.photos.split(',').filter(Boolean).length : 0), 0)} files`],
      ]
    }
    if (config.slug === 'tenants') {
      const tenants = records.filter((row) => row.kind === 'tenant')
      const invitations = records.filter((row) => row.kind === 'invitation')
      return [
        ['Tenants', `${tenants.length}`],
        ['Invited', `${invitations.length}`],
        ['Assigned', `${tenants.filter((row) => row.property).length}`],
        ['Pending invites', `${invitations.filter((row) => row.invitation === 'pending').length}`],
      ]
    }
    if (config.slug === 'leases') {
      return [
        ['Active', `${records.filter((row) => row.status === 'Active').length}`],
        ['Expiring', `${records.filter((row) => row.status === 'Expiring').length}`],
        ['Draft', `${records.filter((row) => row.status === 'Draft').length}`],
        ['Expired', `${records.filter((row) => row.status === 'Expired').length}`],
      ]
    }
    if (config.slug === 'manager-invitations') {
      return [
        ['Pending', `${records.filter((row) => row.status === 'pending').length}`],
        ['Accepted', `${records.filter((row) => row.status === 'accepted').length}`],
        ['Expired', `${records.filter((row) => row.status === 'expired').length}`],
        ['Revoked', `${records.filter((row) => row.status === 'revoked').length}`],
      ]
    }
    if (config.slug === 'rent-management') {
      return [
        ['Charges', `${records.length}`],
        ['Pending', `${records.filter((row) => row.status === 'pending').length}`],
        ['Overdue', `${records.filter((row) => row.status === 'overdue').length}`],
        ['Paid', `${records.filter((row) => row.status === 'paid').length}`],
      ]
    }
    if (config.slug === 'payments') {
      return [
        ['Reported', `${records.length}`],
        ['Pending', `${records.filter((row) => row.status === 'pending').length}`],
        ['Confirmed', `${records.filter((row) => row.status === 'confirmed').length}`],
        ['Rejected', `${records.filter((row) => row.status === 'rejected').length}`],
      ]
    }
    if (config.slug === 'notifications') {
      return [
        ['Notifications', `${records.length}`],
        ['Unread', `${records.filter((row) => row.status === 'unread').length}`],
        ['Read', `${records.filter((row) => row.status === 'read').length}`],
        ['Categories', `${new Set(records.map((row) => row.category).filter(Boolean)).size}`],
      ]
    }
    if (config.slug === 'finances') {
      return [
        ['Expenses', `${records.length}`],
        ['Total', `${records.reduce((total, row) => total + Number(row.amount || 0), 0).toLocaleString()}`],
        ['Categories', `${new Set(records.map((row) => row.category).filter(Boolean)).size}`],
        ['Properties', `${new Set(records.map((row) => row.property).filter(Boolean)).size}`],
      ]
    }
    if (config.slug === 'maintenance') {
      return [
        ['Requests', `${records.length}`],
        ['Open', `${records.filter((row) => ['submitted', 'reviewing', 'assigned'].includes(row.status)).length}`],
        ['In progress', `${records.filter((row) => row.status === 'in_progress').length}`],
        ['Completed', `${records.filter((row) => ['completed', 'rejected'].includes(row.status)).length}`],
      ]
    }
    if (config.slug === 'documents') {
      return [
        ['Documents', `${records.length}`],
        ['Categories', `${new Set(records.map((row) => row.category).filter(Boolean)).size}`],
        ['Private', `${records.filter((row) => row.access === 'private').length}`],
        ['Shared', `${records.filter((row) => row.access !== 'private').length}`],
      ]
    }
    if (config.slug === 'reports') {
      return [
        ['Reports', `${records.length}`],
        ['Types', `${new Set(records.map((row) => row.type).filter(Boolean)).size}`],
        ['PDF', `${records.filter((row) => row.format === 'pdf').length}`],
        ['Other formats', `${records.filter((row) => row.format !== 'pdf').length}`],
      ]
    }
    if (config.slug === 'settings') {
      return [
        ['Organisations', `${records.length}`],
        ['Codes', `${records.filter((row) => row.code).length}`],
        ['With email', `${records.filter((row) => row.email).length}`],
        ['With phone', `${records.filter((row) => row.phone).length}`],
      ]
    }
    if (config.slug === 'rent-intelligence') {
      return records.map((row) => [row.title, row.value])
    }
    const buildings = records.filter((row) => row.kind === 'building')
    const units = records.filter((row) => row.kind === 'unit')
    return [
      ['Buildings', `${buildings.length}`],
      ['Units', `${units.length}`],
      ['Occupied', `${units.filter((row) => row.occupancy === 'occupied').length}`],
      ['Available', `${units.filter((row) => row.occupancy === 'vacant').length}`],
    ]
  }, [isSupabase, config.slug, config.summaries, records])

  function openCreate() {
    setSelected(null)
    setValues(initialValues(config.fields))
    setPhotoPreviews([])
    setFormFiles([])
    setFormError('')
    setFormOpen(true)
  }

  function openSecondaryCreate() {
    setSecondarySelected(null)
    setSecondaryValues(initialValues(config.secondaryFields ?? []))
    setFormError('')
    setSecondaryOpen(true)
  }

  function openEdit(record) {
    if (record.kind === 'building' && config.secondaryFields) {
      setSecondarySelected(record)
      setSecondaryValues(config.secondaryFields.reduce((result, field) => ({
        ...result,
        [field.name]: record[field.name] ?? '',
      }), {}))
      setFormError('')
      setSecondaryOpen(true)
      return
    }
    setSelected(record)
    setValues(config.fields.reduce((result, field) => ({
      ...result,
      [field.name]: record[field.name] ?? '',
    }), {}))
    setPhotoPreviews([])
    setFormFiles([])
    setFormError('')
    setFormOpen(true)
  }

  function selectPhotos(event) {
    const files = Array.from(event.target.files ?? [])
    const previews = files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }))
    photoPreviews.forEach((preview) => URL.revokeObjectURL(preview.url))
    setPhotoPreviews(previews)
    setFormFiles(files)
    setValues((current) => ({ ...current, photos: previews.map((preview) => preview.name).join(', ') }))
  }

  function validate(fields, formValues) {
    const missing = fields.find((field) => !field.readOnly && field.required !== false && !String(formValues[field.name] ?? '').trim())
    return missing ? `${missing.label} is required.` : ''
  }

  async function copyCode(code) {
    try {
      await navigator.clipboard.writeText(code)
      setFeedback('Code copied to the clipboard.')
    } catch {
      setFeedback('The code could not be copied. Select it and copy it manually.')
    }
  }

  async function submit(event) {
    event.preventDefault()
    const validation = validate(config.fields, values)
    if (validation) {
      setFormError(validation)
      return
    }
    setSaving(true)
    setFormError('')
    try {
      let result
      result = selected
        ? await realDataService.update(config.slug, selected.id, values, selected, formFiles)
        : await realDataService.create(config.slug, values, undefined, formFiles)
      setRecords((current) => selected
        ? current.map((record) => record.id === selected.id ? result : record)
        : [result, ...current])
      setFormOpen(false)
      setFeedback('Database operation completed.')
    } catch (submitError) {
      setFormError(submitError.message || 'The operation failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function submitSecondary(event) {
    event.preventDefault()
    const validation = validate(config.secondaryFields ?? [], secondaryValues)
    if (validation) {
      setFormError(validation)
      return
    }
    setSaving(true)
    setFormError('')
    try {
      let result
      result = secondarySelected
        ? await realDataService.update(config.slug, secondarySelected.id, secondaryValues, secondarySelected)
        : await realDataService.create(config.slug, secondaryValues, 'building')
      setRecords((current) => secondarySelected
        ? current.map((record) => record.id === secondarySelected.id ? result : record)
        : [result, ...current])
      setSecondaryOpen(false)
      setFeedback('Database operation completed.')
    } catch (submitError) {
      setFormError(submitError.message || 'The operation failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    try {
      await realDataService.remove(config.slug, confirmDelete.id, confirmDelete.kind)
      setRecords((current) => current.filter((record) => record.id !== confirmDelete.id))
      setConfirmDelete(null)
      setFeedback('Database operation completed.')
    } catch (removeError) {
      setError(removeError.message || 'The record could not be removed.')
    } finally {
      setSaving(false)
    }
  }

  async function reviewPayment(record, approve) {
    setSaving(true)
    setError('')
    try {
      const result = await realDataService.update('payments', record.id, {
        ...record,
        status: approve ? 'confirmed' : 'rejected',
      }, record)
      setRecords((current) => current.map((item) => item.id === record.id ? result : item))
      setFeedback(approve ? 'Payment confirmed and rent balance updated.' : 'Payment rejected and tenant notified.')
    } catch (reviewError) {
      setError(reviewError.message || 'The payment could not be reviewed.')
    } finally {
      setSaving(false)
    }
  }

  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }))
    setPage(1)
  }

  return (
    <main className="workspace-content">
      <div className="workspace-heading">
        <div><span className="section-kicker">RentTrust workspace</span><h1>{config.title}</h1><p>{config.description}</p></div>
        <div className="workspace-heading-actions">
          {!readOnly && config.secondaryAddLabel && <button className="secondary-button" onClick={openSecondaryCreate}><Plus size={16} />{config.secondaryAddLabel}</button>}
          {!readOnly && config.addLabel && <button className="primary-button" onClick={openCreate}><Plus size={16} />{config.addLabel}</button>}
        </div>
      </div>
      <div className="live-banner">
        <AlertCircle size={15} />
        <span>Supabase-backed workspace — database operations use the current authenticated RLS session.</span>
      </div>
      {feedback && <div className="feedback-banner">{feedback}<button onClick={() => setFeedback('')}><X size={14} /></button></div>}
      <section className="summary-grid" aria-label={`${config.title} summary`}>
        {summaryRows.map(([label, value]) => <article className="summary-card" key={label}><span>{label}</span><strong>{value}</strong><small>Live database overview</small></article>)}
      </section>
      <section className="workspace-panel">
        <div className="workspace-toolbar">
          <div className="workspace-search"><Search size={17} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder={`Search ${config.title.toLowerCase()}...`} /></div>
          {config.filters.map((filter) => (
            <select key={filter} value={filters[filter] ?? ''} onChange={(event) => changeFilter(filter, event.target.value)} aria-label={`Filter by ${filter}`}>
              <option value="">All {filter}</option>
              {[...new Set(records.map((record) => record[filter]).filter(Boolean))].map((option) => <option key={option}>{option}</option>)}
            </select>
          ))}
          <button className="secondary-button" onClick={() => { setQuery(''); setFilters({}); setPage(1) }}>Clear filters</button>
        </div>
        {loading ? <div className="state-panel">Loading Supabase records...</div> : error ? <div className="state-panel error"><AlertCircle size={19} />{error}</div> : visible.length ? (
          <>
            <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr>{config.columns.map((column) => <th key={column}>{column.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}</th>)}<th>Actions</th></tr></thead><tbody>
              {visible.map((record) => <tr key={record.id}>{config.columns.map((column) => <td key={column}>{column === 'status' || column === 'occupancy' || column === 'invitation' ? <span className={`status-pill ${String(record[column]).toLowerCase().replaceAll(' ', '-')}`}>{formatValue(record[column])}</span> : formatValue(record[column])}</td>)}
                <td><div className="row-actions"><button onClick={() => setDetail(record)} aria-label="View details"><Eye size={15} /></button>{!readOnly && config.slug === 'payments' && record.status === 'pending' && <><button onClick={() => reviewPayment(record, true)} disabled={saving} aria-label="Confirm payment"><Check size={15} /></button><button className="danger" onClick={() => reviewPayment(record, false)} disabled={saving} aria-label="Reject payment"><X size={15} /></button></>}{!readOnly && <button onClick={() => openEdit(record)} aria-label="Edit"><Pencil size={15} /></button>}{!readOnly && config.allowDelete !== false && <button className="danger" onClick={() => setConfirmDelete(record)} aria-label="Delete"><Trash2 size={15} /></button>}</div></td>
              </tr>)}
            </tbody></table></div>
            <div className="pagination"><span>{filtered.length} records · Page {page} of {pageCount}</span><div><button disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} /></button><button disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight size={16} /></button></div></div>
          </>
        ) : <div className="state-panel"><FileText size={28} /><strong>No records found</strong><span>Change filters or add a new record.</span>{config.addLabel && !readOnly && <button className="primary-button" onClick={openCreate}><Plus size={15} />{config.addLabel}</button>}</div>}
      </section>

      {formOpen && <div className="modal-backdrop" onMouseDown={() => !saving && setFormOpen(false)}><section className="modal-card workspace-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading"><div><span className="section-kicker">{selected ? 'Edit record' : 'Create record'}</span><h2>{selected ? `Edit ${config.title}` : config.addLabel}</h2></div><button onClick={() => setFormOpen(false)} disabled={saving}><X size={20} /></button></div>
        <p className="modal-intro">This form writes to the authenticated Supabase session and is controlled by RLS.</p>
        <form onSubmit={submit} className="workspace-form">
          {config.fields.map((field) => <label key={field.name}>{field.label}{field.type === 'textarea' ? <textarea value={values[field.name]} disabled={field.readOnly} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} /> : field.type === 'select' ? <select value={values[field.name]} disabled={field.readOnly} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : field.type === 'file' ? <input type="file" multiple accept="image/*,.pdf" disabled={field.readOnly} onChange={field.name === 'photos' ? selectPhotos : (event) => { const files = Array.from(event.target.files ?? []); setFormFiles(files); setValues({ ...values, [field.name]: files.map((file) => file.name).join(', ') }) }} /> : <input type={field.type} value={values[field.name]} disabled={field.readOnly} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />}</label>)}
          {photoPreviews.length > 0 && <div className="photo-preview-grid">{photoPreviews.map((preview) => <label key={preview.url}><img src={preview.url} alt={preview.name} /><input type="radio" name="primary-cover" checked={values.cover === preview.name} onChange={() => setValues({ ...values, cover: preview.name })} /><span>Use as cover</span></label>)}</div>}
          {formError && <div className="form-error"><AlertCircle size={15} />{formError}</div>}
          <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : selected ? 'Save changes' : 'Create record'}</button></div>
        </form>
      </section></div>}

      {secondaryOpen && <div className="modal-backdrop" onMouseDown={() => !saving && setSecondaryOpen(false)}><section className="modal-card workspace-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading"><div><span className="section-kicker">{secondarySelected ? 'Edit building' : 'Create building'}</span><h2>{secondarySelected ? 'Edit building' : config.secondaryAddLabel}</h2></div><button onClick={() => setSecondaryOpen(false)} disabled={saving}><X size={20} /></button></div>
        <p className="modal-intro">This form writes to the authenticated Supabase session and is controlled by RLS.</p>
        <form onSubmit={submitSecondary} className="workspace-form">
          {(config.secondaryFields ?? []).map((field) => <label key={field.name}>{field.label}{field.type === 'textarea' ? <textarea value={secondaryValues[field.name]} onChange={(event) => setSecondaryValues({ ...secondaryValues, [field.name]: event.target.value })} /> : <input type={field.type} value={secondaryValues[field.name]} onChange={(event) => setSecondaryValues({ ...secondaryValues, [field.name]: event.target.value })} />}</label>)}
          {formError && <div className="form-error"><AlertCircle size={15} />{formError}</div>}
          <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setSecondaryOpen(false)} disabled={saving}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : secondarySelected ? 'Save building' : 'Create building'}</button></div>
        </form>
      </section></div>}

      {detail && <div className="modal-backdrop" onMouseDown={() => setDetail(null)}><section className="modal-card workspace-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="section-kicker">Record details</span><h2>{detail.name || detail.title || detail.tenant || detail.description || detail.issue || detail.unit}</h2></div><button onClick={() => setDetail(null)}><X size={20} /></button></div><div className="detail-grid">{config.fields.map((field) => <div key={field.name}><span>{field.label}</span>{field.name === 'proof' && detail.proofUrl ? <a href={detail.proofUrl} target="_blank" rel="noreferrer">View receipt or picture</a> : <strong>{formatValue(detail[field.name])}</strong>}</div>)}</div>{detail.code && <div className="form-actions"><button className="secondary-button" onClick={() => copyCode(detail.code)}><Copy size={15} />Copy code</button></div>}<div className="form-actions"><button className="secondary-button" onClick={() => setDetail(null)}>Close</button>{!readOnly && <button className="primary-button" onClick={() => { setDetail(null); openEdit(detail) }}>Edit record</button>}</div></section></div>}

      {confirmDelete && <div className="modal-backdrop" onMouseDown={() => !saving && setConfirmDelete(null)}><section className="modal-card confirm-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="section-kicker">Confirm deletion</span><h2>Remove record?</h2></div></div><p className="modal-intro">This deletes the record through the authenticated Supabase session and RLS.</p><div className="form-actions"><button className="secondary-button" onClick={() => setConfirmDelete(null)} disabled={saving}>Cancel</button><button className="delete-button" onClick={remove} disabled={saving}>{saving ? 'Removing...' : 'Delete record'}</button></div></section></div>}
    </main>
  )
}
