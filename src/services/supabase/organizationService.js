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
