import { lower, requireData, requireUser, supabase, toNumber } from './base'

export const paymentService = {
  async list() {
    return requireData(await supabase
      .from('payments')
      .select('*, leases(properties(name), units(unit_number)), profiles(full_name)')
      .order('created_at', { ascending: false }))
  },

  async listForTenant(tenantId) {
    return requireData(await supabase
      .from('payments')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }))
  },

  async get(id) {
    return requireData(await supabase
      .from('payments')
      .select('*, leases(properties(name), units(unit_number)), profiles(full_name)')
      .eq('id', id)
      .single())
  },

  async createPending(input) {
    const user = await requireUser()
    return requireData(await supabase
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
      .select('*, leases(properties(name), units(unit_number)), profiles(full_name)')
      .single())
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
