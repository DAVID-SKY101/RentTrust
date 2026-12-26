import { lower, requireData, requireUser, supabase } from './base'

export const documentService = {
  async list() {
    return requireData(await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false }))
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        name: input.name,
        category: lower(input.category ?? 'other'),
        related_to: input.relatedTo ?? null,
        storage_path: input.storagePath ?? null,
        access_level: lower(input.access ?? 'private'),
      })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('documents')
      .update({
        name: input.name,
        category: lower(input.category ?? 'other'),
        related_to: input.relatedTo ?? null,
        storage_path: input.storagePath ?? null,
        access_level: lower(input.access ?? 'private'),
      })
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('documents').delete().eq('id', id))
  },
}
