import { requireData, requireUser, supabase } from './base'

export const tenantService = {
  async list() {
    const user = await requireUser()
    const profile = requireData(await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single())
    let query = supabase
      .from('profiles')
      .select('id,full_name,phone,avatar_path,role,tenant_details(*)')
      .eq('role', 'tenant')
      .order('full_name')
    if (profile.role === 'tenant') query = query.eq('id', user.id)
    return requireData(await query)
  },

  async get(id) {
    return requireData(await supabase
      .from('profiles')
      .select('id,full_name,phone,avatar_path,role,tenant_details(*)')
      .eq('id', id)
      .single())
  },

  async update(id, input) {
    requireData(await supabase
      .from('profiles')
      .update({ full_name: input.name ?? input.fullName })
      .eq('id', id))
    return requireData(await supabase
      .from('tenant_details')
      .upsert({
        user_id: id,
        phone: input.phone ?? null,
        emergency_contact_name: input.emergencyContactName ?? null,
        emergency_contact_phone: input.emergencyContactPhone ?? null,
        notes: input.notes ?? null,
      })
      .select()
      .single())
  },

  async invite(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('tenant_invitations')
      .insert({
        property_id: input.propertyId,
        unit_id: input.unitId ?? null,
        invited_email: input.email,
        token_hash: input.tokenHash,
        status: 'pending',
        expires_at: input.expiresAt,
        invited_by: user.id,
      })
      .select()
      .single())
  },

  async listInvitations(propertyId) {
    let query = supabase
      .from('tenant_invitations')
      .select('*')
      .order('created_at', { ascending: false })
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async updateInvitation(id, input) {
    return requireData(await supabase
      .from('tenant_invitations')
      .update({
        status: input.status,
      })
      .eq('id', id)
      .select()
      .single())
  },

  async revokeInvitation(id) {
    return this.updateInvitation(id, { status: 'revoked' })
  },

  async listAssignments(tenantId) {
    return requireData(await supabase
      .from('leases')
      .select('*, properties(name), units(unit_number)')
      .eq('tenant_id', tenantId)
      .order('start_date', { ascending: false }))
  },
}
