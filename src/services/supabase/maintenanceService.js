import { lower, requireData, requireUser, supabase } from './base'

function statusPayload(value) {
  const status = lower(value ?? 'submitted')
  const map = {
    open: 'submitted',
    submitted: 'submitted',
    reviewing: 'reviewing',
    assigned: 'assigned',
    in_progress: 'in_progress',
    completed: 'completed',
    closed: 'rejected',
    rejected: 'rejected',
  }
  return map[status] ?? status
}

function maintenancePayload(input) {
  const description = input.description ?? input.issue
  return {
    property_id: input.propertyId,
    unit_id: input.unitId ?? null,
    assigned_to: input.assignedTo ?? input.personnelId ?? null,
    title: input.title ?? (description ? description.slice(0, 80) : 'Maintenance request'),
    description,
    priority: lower(input.priority ?? 'medium'),
    status: statusPayload(input.status),
    image_paths: input.imagePaths ?? [],
    resolution_notes: input.resolutionNotes ?? null,
  }
}

export const maintenanceService = {
  async list(propertyId) {
    let query = supabase
      .from('maintenance_requests')
      .select('*, properties(name), units(unit_number), profiles!maintenance_requests_assigned_to_fkey(full_name)')
      .order('created_at', { ascending: false })
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async get(id) {
    return requireData(await supabase
      .from('maintenance_requests')
      .select('*')
      .eq('id', id)
      .single())
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('maintenance_requests')
      .insert({ ...maintenancePayload(input), requested_by: user.id })
      .select('*, properties(name), units(unit_number), profiles!maintenance_requests_assigned_to_fkey(full_name)')
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('maintenance_requests')
      .update(maintenancePayload(input))
      .eq('id', id)
      .select('*, properties(name), units(unit_number), profiles!maintenance_requests_assigned_to_fkey(full_name)')
      .single())
  },

  async assign(id, assignedTo) {
    return requireData(await supabase
      .from('maintenance_requests')
      .update({ assigned_to: assignedTo, status: 'assigned' })
      .eq('id', id)
      .select()
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('maintenance_requests').delete().eq('id', id))
  },
}
