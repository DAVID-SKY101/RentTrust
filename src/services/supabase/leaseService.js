import { lower, requireData, requireUser, supabase, toNumber } from './base'

function leasePayload(input) {
  const status = lower(input.status ?? 'draft')
  const frequency = lower(input.rentFrequency ?? input.frequency)
  if (frequency && !['monthly', 'yearly'].includes(frequency)) {
    throw new Error('Lease rent frequency must be monthly or yearly.')
  }
  return {
    property_id: input.propertyId,
    unit_id: input.unitId,
    tenant_id: input.tenantId,
    start_date: input.startDate,
    end_date: input.endDate,
    rent_amount: toNumber(input.rentAmount ?? input.rent),
    rent_frequency: frequency ?? 'monthly',
    security_deposit: toNumber(input.securityDeposit ?? input.deposit ?? 0),
    terms: input.terms ?? null,
    status,
  }
}

export const leaseService = {
  async list() {
    return requireData(await supabase
      .from('leases')
      .select('*, properties(name), units(unit_number), profiles(full_name)')
      .order('start_date', { ascending: false }))
  },

  async get(id) {
    return requireData(await supabase
      .from('leases')
      .select('*, properties(name), units(unit_number), profiles(full_name)')
      .eq('id', id)
      .single())
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('leases')
      .insert({ ...leasePayload(input), created_by: user.id })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('leases')
      .update(leasePayload(input))
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('leases').delete().eq('id', id))
  },

  async renew(input) {
    return requireData(await supabase.rpc('renew_lease', {
      p_lease_id: input.leaseId,
      p_start_date: input.startDate,
      p_end_date: input.endDate,
      p_rent_amount: toNumber(input.rentAmount),
      p_rent_frequency: lower(input.rentFrequency),
      p_security_deposit: toNumber(input.securityDeposit ?? 0),
      p_terms: input.terms ?? null,
    }))
  },
}
