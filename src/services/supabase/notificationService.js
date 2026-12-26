import { lower, requireData, requireUser, supabase } from './base'

export const notificationService = {
  async list() {
    return requireData(await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false }))
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('notifications')
      .insert({
        user_id: user.id,
        title: input.title,
        message: input.message ?? null,
        category: lower(input.category ?? 'system'),
        status: lower(input.status ?? 'unread'),
      })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('notifications')
      .update({
        title: input.title,
        message: input.message ?? null,
        category: lower(input.category ?? 'system'),
        status: lower(input.status ?? 'unread'),
        read_at: lower(input.status ?? 'unread') === 'read' ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('notifications').delete().eq('id', id))
  },
}
