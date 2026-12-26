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

async function assertUnitProperty(propertyId, unitId) {
  const unit = requireData(await supabase
    .from('units')
    .select('property_id')
    .eq('id', unitId)
    .single())
  if (unit.property_id !== propertyId) {
    throw new Error('The selected unit does not belong to the selected property.')
  }
}

async function assertNoActiveOverlap(unitId, startDate, endDate, excludeId) {
  let query = supabase
    .from('leases')
    .select('id')
    .eq('unit_id', unitId)
    .eq('status', 'active')
    .lte('start_date', endDate)
    .gte('end_date', startDate)
  if (excludeId) query = query.neq('id', excludeId)
  const overlaps = requireData(await query.limit(1))
  if (overlaps.length) {
    throw new Error('This unit already has an active lease during the selected dates.')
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
    const payload = leasePayload(input)
    await assertUnitProperty(payload.property_id, payload.unit_id)
    if (payload.status === 'active') {
      await assertNoActiveOverlap(payload.unit_id, payload.start_date, payload.end_date)
    }
    return requireData(await supabase
      .from('leases')
      .insert({ ...payload, created_by: user.id })
      .select()
      .single())
  },

  async update(id, input) {
    const payload = leasePayload(input)
    await assertUnitProperty(payload.property_id, payload.unit_id)
    if (payload.status === 'active') {
      await assertNoActiveOverlap(payload.unit_id, payload.start_date, payload.end_date, id)
    }
    return requireData(await supabase
      .from('leases')
      .update(payload)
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
