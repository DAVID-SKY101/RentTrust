import { lower, requireData, requireUser, supabase } from './base'

function propertyPayload(input, ownerId) {
  const payload = {
    owner_id: ownerId,
    name: input.name,
    property_type: lower(input.propertyType ?? input.type ?? 'residential'),
    description: input.description ?? null,
    address: input.address,
    city: input.city ?? input.location ?? null,
    state: input.state ?? null,
    country: input.country ?? 'Nigeria',
    status: lower(input.status ?? 'active'),
  }
  if (input.id) payload.id = input.id
  return payload
}

export const propertyService = {
  async list() {
    return requireData(await supabase
      .from('properties')
      .select('*, buildings(count), property_images(*)')
      .order('created_at', { ascending: false }))
  },

  async get(id) {
    return requireData(await supabase
      .from('properties')
      .select('*, buildings(*), property_images(*)')
      .eq('id', id)
      .single())
  },

  async findByCode(code) {
    return requireData(await supabase
      .from('properties')
      .select('id,name,code,address,city,state,country')
      .eq('code', code)
      .maybeSingle())
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('properties')
      .insert(propertyPayload(input, user.id))
      .select()
      .single())
  },

  async update(id, input) {
    const payload = propertyPayload(input)
    delete payload.owner_id
    delete payload.id
    return requireData(await supabase
      .from('properties')
      .update(payload)
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('properties').delete().eq('id', id))
  },

  async listImages(propertyId) {
    return requireData(await supabase
      .from('property_images')
      .select('*')
      .eq('property_id', propertyId)
      .order('created_at'))
  },

  async createImage(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('property_images')
      .insert({
        property_id: input.propertyId,
        storage_path: input.storagePath,
        caption: input.caption ?? null,
        is_cover: input.isCover ?? false,
        uploaded_by: user.id,
      })
      .select()
      .single())
  },

  async setCover(propertyId, imageId) {
    requireData(await supabase
      .from('property_images')
      .update({ is_cover: false })
      .eq('property_id', propertyId)
      .eq('is_cover', true))
    return requireData(await supabase
      .from('property_images')
      .update({ is_cover: true })
      .eq('id', imageId)
      .eq('property_id', propertyId)
      .select()
      .single())
  },

  async removeImage(imageId) {
    return requireData(await supabase.from('property_images').delete().eq('id', imageId))
  },
}
