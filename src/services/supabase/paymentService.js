import { lower, requireData, requireUser, supabase, toNumber } from './base'

async function attachTenantProfiles(rows) {
  const tenantIds = [...new Set(rows.map((row) => row.tenant_id).filter(Boolean))]
  if (!tenantIds.length) return rows

  const profiles = requireData(await supabase
    .from('profiles')
    .select('id,full_name')
    .in('id', tenantIds))
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]))

  return rows.map((row) => ({
    ...row,
    profiles: profilesById.get(row.tenant_id) ?? null,
  }))
}

async function attachProofLinks(rows) {
  return Promise.all(rows.map(async (row) => {
    if (!row.proof_storage_path) return { ...row, proof_url: null }
    const result = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(row.proof_storage_path, 60 * 30)
    return { ...row, proof_url: result.error ? null : result.data.signedUrl }
  }))
}

export const paymentService = {
  async list() {
    const rows = requireData(await supabase
      .from('payments')
      .select('*, leases(properties(name), units(unit_number))')
      .order('created_at', { ascending: false }))
    return attachProofLinks(await attachTenantProfiles(rows))
  },

  async listForTenant(tenantId) {
    const rows = requireData(await supabase
      .from('payments')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }))
    return attachProofLinks(rows)
  },

  async get(id) {
    const row = requireData(await supabase
      .from('payments')
      .select('*, leases(properties(name), units(unit_number))')
      .eq('id', id)
      .single())
    return (await attachProofLinks(await attachTenantProfiles([row])))[0]
  },

  async submitForRent(input) {
    return requireData(await supabase.rpc('submit_rent_payment', {
      p_rent_charge_id: input.rentChargeId,
      p_amount: toNumber(input.amount),
      p_method: lower(input.method),
      p_paid_at: input.paidAt ?? new Date().toISOString(),
      p_reference: input.reference ?? null,
      p_proof_storage_path: input.proofStoragePath ?? null,
      p_notes: input.notes ?? null,
    }))
  },

  async reviewRentPayment(id, approve, reviewNote) {
    return requireData(await supabase.rpc('review_rent_payment', {
      p_payment_id: id,
      p_approve: approve,
      p_review_note: reviewNote ?? null,
    }))
  },

  async createPending(input) {
    const user = await requireUser()
    const row = requireData(await supabase
      .from('payments')
      .insert({
        lease_id: input.leaseId,
        tenant_id: user.id,
        amount: toNumber(input.amount),
        currency: input.currency ?? 'NGN',
        payment_method: lower(input.paymentMethod ?? input.method ?? 'bank_transfer'),
        payment_reference: input.paymentReference ?? input.reference ?? null,
        paid_at: input.paidAt ?? input.paymentDate ?? null,
        proof_storage_path: input.proofStoragePath ?? null,
        notes: input.notes ?? null,
        status: 'pending',
      })
      .select('*, leases(properties(name), units(unit_number))')
      .single())
    return (await attachTenantProfiles([row]))[0]
  },

  async confirm(id, reviewNote) {
    return requireData(await supabase.rpc('confirm_payment', {
      p_payment_id: id,
      p_review_note: reviewNote ?? null,
    }))
  },

  async reject(id, reviewNote) {
    return requireData(await supabase.rpc('reject_payment', {
      p_payment_id: id,
      p_review_note: reviewNote ?? null,
    }))
  },

  async listAllocations(paymentId) {
    return requireData(await supabase
      .from('payment_allocations')
      .select('*')
      .eq('payment_id', paymentId)
      .order('created_at'))
  },

  async allocate(input) {
    return requireData(await supabase.rpc('allocate_payment', {
      p_payment_id: input.paymentId,
      p_rent_charge_id: input.rentChargeId,
      p_amount: toNumber(input.amount),
    }))
  },
}
