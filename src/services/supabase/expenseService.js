import { requireData, requireUser, supabase, toNumber } from './base'

export const expenseService = {
  async list(propertyId) {
    let query = supabase.from('expenses').select('*, properties(name), units(unit_number)').order('expense_date', { ascending: false })
    if (propertyId) query = query.eq('property_id', propertyId)
    return requireData(await query)
  },

  async get(id) {
    return requireData(await supabase.from('expenses').select('*').eq('id', id).single())
  },

  async create(input) {
    const user = await requireUser()
    return requireData(await supabase
      .from('expenses')
      .insert({
        property_id: input.propertyId,
        unit_id: input.unitId ?? null,
        recorded_by: user.id,
        category: input.category,
        description: input.description ?? null,
        amount: toNumber(input.amount),
        currency: input.currency ?? 'NGN',
        expense_date: input.expenseDate ?? input.date,
        receipt_storage_path: input.receiptStoragePath ?? null,
      })
      .select('*, properties(name), units(unit_number)')
      .single())
  },

  async update(id, input) {
    return requireData(await supabase
      .from('expenses')
      .update({
        property_id: input.propertyId,
        unit_id: input.unitId ?? null,
        category: input.category,
        description: input.description ?? null,
        amount: toNumber(input.amount),
        currency: input.currency ?? 'NGN',
        expense_date: input.expenseDate ?? input.date,
        receipt_storage_path: input.receiptStoragePath ?? null,
      })
      .eq('id', id)
      .select('*, properties(name), units(unit_number)')
      .single())
  },

  async remove(id) {
    return requireData(await supabase.from('expenses').delete().eq('id', id))
  },
}
