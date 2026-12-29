import { requireData, requireUser, supabase } from './base'

function organizationPayload(input) {
  return {
    name: input.name,
    description: input.description ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    address: input.address ?? null,
  }
}

export const organizationService = {
  async list() {
    return requireData(await supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: false }))
  },

  async get(id) {
    return requireData(await supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .single())
  },

  async findByCode(code) {
    return requireData(await supabase
      .from('organizations')
      .select('id,name,code,description,email,phone,address')
      .eq('code', code)
      .maybeSingle())
  },

  async joinByCode(code, role) {
    return requireData(await supabase.rpc('join_organization_by_code', {
      p_code: code,
      p_role: role,
    }))
  },

  async listPendingTenantRequests() {
    return requireData(await supabase.rpc('list_pending_tenant_requests'))
  },

  async getMyMembership(userId) {
    return requireData(await supabase
      .from('organization_members')
      .select('id,organization_id,role,status,created_at,organizations(name)')
      .eq('user_id', userId)
      .eq('role', 'tenant')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle())
  },

  async approveTenant(memberId, propertyId, unitId, startDate, termMonths) {
    return requireData(await supabase.rpc('approve_tenant_membership', {
      p_member_id: memberId,
      p_property_id: propertyId,
      p_unit_id: unitId,
      p_start_date: startDate,
      p_term_months: Number(termMonths) || 12,
    }))
  },

  async rejectTenant(memberId) {
    return requireData(await supabase.rpc('reject_tenant_membership', {
      p_member_id: memberId,
    }))
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('organizations')
      .insert({ ...organizationPayload(input), owner_id: user.id })
      .select()
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('organizations')
      .update(organizationPayload(input))
      .eq('id', id)
      .select()
      .single())
  },
}
