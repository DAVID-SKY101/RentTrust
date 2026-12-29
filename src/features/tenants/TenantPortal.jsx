import { useCallback, useEffect, useMemo, useState } from 'react'
import { BellRing, CheckCircle2, Clock3, Upload, WalletCards } from 'lucide-react'
import { useAuth } from '../auth/authContext'
import { organizationService } from '../../services/supabase/organizationService'
import { paymentService } from '../../services/supabase/paymentService'
import { rentService } from '../../services/supabase/rentService'
import { storageService } from '../../services/supabase/storageService'

function money(value) {
  return `${Number(value || 0).toLocaleString()} NGN`
}

function PaymentForm({ charge, onCancel, onSubmitted }) {
  const [amount, setAmount] = useState(String(Number(charge.amount) - Number(charge.amount_paid || 0)))
  const [method, setMethod] = useState('bank_transfer')
  const [reference, setReference] = useState('')
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [proof, setProof] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      let proofStoragePath = null
      if (proof) proofStoragePath = await storageService.upload(proof, 'payment-proofs', 'payment-proofs')
      await paymentService.submitForRent({
        rentChargeId: charge.id,
        amount,
        method,
        reference,
        paidAt: new Date(`${paidAt}T12:00:00`).toISOString(),
        notes,
        proofStoragePath,
      })
      await onSubmitted()
    } catch (submitError) {
      setError(submitError.message || 'The payment report could not be sent.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="tenant-payment-form" onSubmit={submit}>
      <label>Amount paid (NGN)<input type="number" min="1" step="0.01" max={Number(charge.amount) - Number(charge.amount_paid || 0)} value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
      <label>Payment method<select value={method} onChange={(event) => setMethod(event.target.value)}><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="pos">POS</option><option value="card">Card</option></select></label>
      <label>Date paid<input type="date" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} required /></label>
      {method !== 'cash' && <label>Reference (optional)<input value={reference} onChange={(event) => setReference(event.target.value)} /></label>}
      <label className="tenant-proof-field">Receipt or payment picture (optional)
        <span><Upload size={15} />{proof?.name || 'Choose an image or PDF'}</span>
        <input type="file" accept="image/*,.pdf" onChange={(event) => setProof(event.target.files?.[0] ?? null)} />
      </label>
      <label className="tenant-payment-notes">Note (optional)<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={method === 'cash' ? 'For example: cash handed to the landlord in person' : 'Add a short note'} /></label>
      {error && <div className="form-error">{error}</div>}
      <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel} disabled={saving}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Sending...' : 'Send payment for confirmation'}</button></div>
    </form>
  )
}

export default function TenantPortal() {
  const { user, profile } = useAuth()
  const [charges, setCharges] = useState([])
  const [payments, setPayments] = useState([])
  const [membership, setMembership] = useState(null)
  const [selectedCharge, setSelectedCharge] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    if (!user?.id) return
    setError('')
    try {
      const [nextCharges, nextPayments, nextMembership] = await Promise.all([
        rentService.listForTenant(user.id),
        paymentService.listForTenant(user.id),
        organizationService.getMyMembership(user.id),
      ])
      setCharges(nextCharges)
      setPayments(nextPayments)
      setMembership(nextMembership)
    } catch (loadError) {
      setError(loadError.message || 'Your rent information could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    void load()
    const timer = window.setInterval(load, 20000)
    return () => window.clearInterval(timer)
  }, [load])

  const outstanding = useMemo(() => charges.reduce((sum, charge) => {
    if (charge.status === 'paid') return sum
    return sum + Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0))
  }, 0), [charges])

  async function paymentSubmitted() {
    setSelectedCharge(null)
    setMessage('Your payment report was sent to the landlord. It remains pending until they confirm receipt.')
    await load()
  }

  return (
    <main className="workspace-content tenant-portal">
      <div className="workspace-heading">
        <div><span className="section-kicker">Tenant workspace</span><h1>Hello, {profile?.full_name || user?.email || 'tenant'}</h1><p>View your rent and send payments to your landlord for confirmation.</p></div>
        <button className="secondary-button" onClick={() => { setLoading(true); void load() }}>Refresh</button>
      </div>
      {message && <div className="feedback-banner">{message}</div>}
      {error && <div className="form-error">{error}</div>}
      {membership?.status === 'pending' && <section className="tenant-status-banner"><Clock3 size={18} /><div><strong>Waiting for landlord approval</strong><span>Your landlord invitation code was accepted. Rent and payment actions will appear after the landlord assigns your unit.</span></div></section>}
      {membership?.status === 'rejected' && <section className="tenant-status-banner tenant-status-error"><BellRing size={18} /><div><strong>Tenant request not approved</strong><span>Contact the landlord if you believe this is a mistake.</span></div></section>}

      <section className="summary-grid tenant-summary">
        <article className="summary-card"><span>Open rent balance</span><strong>{money(outstanding)}</strong><small>Pending landlord confirmation is shown below.</small></article>
        <article className="summary-card"><span>Rent charges</span><strong>{charges.length}</strong><small>From your approved tenancy.</small></article>
        <article className="summary-card"><span>Payment reports</span><strong>{payments.length}</strong><small>Cash and proof submissions.</small></article>
      </section>

      <section className="tenant-portal-section">
        <div className="tenant-section-heading"><div><span className="section-kicker">Your tenancy</span><h2>Rent charges</h2></div><WalletCards size={20} /></div>
        {loading ? <div className="state-panel">Loading rent charges...</div> : charges.length ? <div className="tenant-charge-list">
          {charges.map((charge) => {
            const pending = payments.find((payment) => payment.rent_charge_id === charge.id && payment.status === 'pending')
            const remaining = Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0))
            return <article className="tenant-charge-card" key={charge.id}>
              <div className="tenant-charge-top"><div><strong>{charge.leases?.properties?.name || 'Your property'} · {charge.leases?.units?.unit_number || 'Unit'}</strong><span>{charge.period_start || 'Rent period'} through {charge.period_end || '—'}</span></div><span className={`status-pill ${String(charge.status).replaceAll('_', '-')}`}>{String(charge.status).replaceAll('_', ' ')}</span></div>
              <div className="tenant-charge-values"><div><span>Rent</span><strong>{money(charge.amount)}</strong></div><div><span>Due</span><strong>{charge.due_date}</strong></div><div><span>Remaining</span><strong>{money(remaining)}</strong></div></div>
              {pending ? <p className="tenant-pending-note"><Clock3 size={15} />{money(pending.amount)} reported. Waiting for landlord confirmation.</p> : charge.status !== 'paid' && <button className="primary-button" onClick={() => setSelectedCharge(charge)}>Report a payment</button>}
              {selectedCharge?.id === charge.id && <PaymentForm charge={charge} onCancel={() => setSelectedCharge(null)} onSubmitted={paymentSubmitted} />}
            </article>
          })}
        </div> : !loading && <div className="state-panel"><CheckCircle2 size={25} /><strong>No rent charges yet</strong><span>Your landlord will assign a property and unit when approving your tenant request.</span></div>}
      </section>

      <section className="tenant-portal-section">
        <div className="tenant-section-heading"><div><span className="section-kicker">History</span><h2>Payment reports</h2></div></div>
        {payments.length ? <div className="tenant-payment-history">{payments.map((payment) => <article key={payment.id}><div><strong>{money(payment.amount)} · {payment.payment_method?.replaceAll('_', ' ')}</strong><span>{new Date(payment.paid_at || payment.created_at).toLocaleDateString()}</span></div><span className={`status-pill ${payment.status}`}>{payment.status}</span>{payment.proof_url && <a href={payment.proof_url} target="_blank" rel="noreferrer">View receipt</a>}{payment.review_note && <p>{payment.review_note}</p>}</article>)}</div> : <div className="state-panel"><span>No payment reports yet.</span></div>}
      </section>
    </main>
  )
}
