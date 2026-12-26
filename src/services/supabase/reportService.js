import { lower, requireData, requireUser, supabase } from './base'

export const reportService = {
  async list() {
    return requireData(await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false }))
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('reports')
      .insert({
        user_id: user.id,
        name: input.name,
        report_type: lower(input.type ?? 'property'),
        from_date: input.fromDate ?? null,
        to_date: input.toDate ?? null,
        property_id: input.propertyId ?? null,
        export_format: lower(input.format ?? 'pdf'),
      })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('reports')
      .update({
        name: input.name,
        report_type: lower(input.type ?? 'property'),
        from_date: input.fromDate ?? null,
        to_date: input.toDate ?? null,
        property_id: input.propertyId ?? null,
        export_format: lower(input.format ?? 'pdf'),
      })
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('reports').delete().eq('id', id))
  },
}
