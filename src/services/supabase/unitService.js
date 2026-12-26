import { lower, requireData, supabase, toNumber } from './base'
import { buildingService } from './buildingService'

function unitPayload(input) {
  const rentFrequency = lower(input.rentFrequency ?? input.frequency)
  if (rentFrequency && !['monthly', 'yearly'].includes(rentFrequency)) {
    throw new Error('Rent frequency must be monthly or yearly.')
  }
  return {
    property_id: input.propertyId,
    building_id: input.buildingId ?? null,
    unit_number: input.unitNumber ?? input.unit,
    unit_type: lower(input.unitType ?? input.type ?? 'apartment'),
    description: input.description ?? null,
    rent_amount: toNumber(input.rentAmount ?? input.rent),
    rent_frequency: rentFrequency ?? 'monthly',
    status: lower(input.status ?? input.occupancy ?? 'vacant'),
  }
}

export const unitService = {
  async list(propertyId) {
    let query = supabase
      .from('units')
      .select('*, properties(name), buildings(name)')
      .order('unit_number')
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async get(id) {
    return requireData(await supabase
      .from('units')
      .select('*, properties(name), buildings(name)')
      .eq('id', id)
      .single())
  },

  async create(input) {
    let buildingId = input.buildingId
    if (!buildingId && input.buildingName) {
      const building = await buildingService.findByName(input.propertyId, input.buildingName)
      if (!building) throw new Error('The selected building does not exist for this property.')
      buildingId = building.id
    }
    return requireData(await supabase
      .from('units')
      .insert(unitPayload({ ...input, buildingId }))
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('units')
      .update(unitPayload(input))
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('units').delete().eq('id', id))
  },
}
