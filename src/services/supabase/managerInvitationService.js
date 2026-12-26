import { lower, requireData, requireUser, supabase } from './base'

export const managerInvitationService = {
  async list(propertyId) {
    let query = supabase
      .from('manager_invitations')
      .select('*')
      .order('created_at', { ascending: false })
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('manager_invitations')
      .insert({
        property_id: input.propertyId,
        invited_email: input.email,
        token_hash: input.tokenHash,
        permissions: input.permissions ?? {},
        status: 'pending',
        expires_at: input.expiresAt,
        invited_by: user.id,
      })
      .select()
      .single())
  },

  async update(id, input) {
    const status = lower(input.status)
    if (!['pending', 'accepted', 'expired', 'revoked'].includes(status)) {
      throw new Error('Invalid manager invitation status.')
    }
    return requireData(await supabase
      .from('manager_invitations')
      .update({ status })
      .eq('id', id)
      .select()
      .single())
  },

  async revoke(id) {
    return this.update(id, { status: 'revoked' })
  },
}
