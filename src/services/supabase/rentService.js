import { lower, requireData, supabase, toNumber } from './base'

function rentPayload(input) {
  const status = lower(input.status ?? 'pending')
  return {
    lease_id: input.leaseId,
    tenant_id: input.tenantId,
    amount: toNumber(input.amount),
    amount_paid: toNumber(input.amountPaid ?? 0),
    due_date: input.dueDate,
    period_start: input.periodStart ?? null,
    period_end: input.periodEnd ?? null,
    status,
  }
}

export const rentService = {
  async list() {
    return requireData(await supabase
      .from('rent_charges')
      .select('*, leases(properties(name), units(unit_number)), profiles!rent_charges_tenant_id_fkey(full_name)')
      .order('due_date', { ascending: false }))
  },

  async listForTenant(tenantId) {
    return requireData(await supabase
      .from('rent_charges')
      .select('*, leases(properties(name), units(unit_number)), profiles!rent_charges_tenant_id_fkey(full_name)')
      .eq('tenant_id', tenantId)
      .order('due_date', { ascending: false }))
  },

  async listOutstanding() {
    return requireData(await supabase
      .from('rent_charges')
      .select('*, leases(properties(name), units(unit_number)), profiles!rent_charges_tenant_id_fkey(full_name)')
      .in('status', ['pending', 'partially_paid', 'overdue'])
      .order('due_date'))
  },

  async get(id) {
    return requireData(await supabase.from('rent_charges').select('*').eq('id', id).single())
  },

  async create(input) {
    return requireData(await supabase
      .from('rent_charges')
      .insert(rentPayload(input))
      .select('*, leases(properties(name), units(unit_number)), profiles!rent_charges_tenant_id_fkey(full_name)')
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('rent_charges')
      .update(rentPayload(input))
      .eq('id', id)
      .select('*, leases(properties(name), units(unit_number)), profiles!rent_charges_tenant_id_fkey(full_name)')
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('rent_charges').delete().eq('id', id))
  },

  async generate(input) {
    return requireData(await supabase.rpc('generate_rent_charges', {
      p_lease_id: input.leaseId,
      p_period_start: input.periodStart,
      p_period_end: input.periodEnd,
      p_due_date: input.dueDate,
    }))
  },
}
