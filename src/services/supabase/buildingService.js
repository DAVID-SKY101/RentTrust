import { requireData, supabase } from './base'

export const buildingService = {
  async list(propertyId) {
    let query = supabase.from('buildings').select('*').order('name')
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async findByName(propertyId, name) {
    return requireData(await supabase
      .from('buildings')
      .select('id,name')
      .eq('property_id', propertyId)
      .ilike('name', name)
      .limit(1)
      .maybeSingle())
  },

  async create(input) {
    return requireData(await supabase
      .from('buildings')
      .insert({
        property_id: input.propertyId,
        name: input.name ?? input.building,
        description: input.description ?? null,
      })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('buildings')
      .update({
        name: input.name ?? input.building,
        description: input.description ?? null,
      })
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('buildings').delete().eq('id', id))
  },
}
