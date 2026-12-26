import { supabase } from '../../lib/supabase'

export { supabase }

export function requireData(result) {
  if (result.error) throw result.error
  return result.data
}

export async function requireUser() {
  const result = await supabase.auth.getUser()
  if (result.error) throw result.error
  if (!result.data.user) throw new Error('Authentication is required for this operation.')
  return result.data.user
}

export function lower(value) {
  return value == null ? value : String(value).trim().toLowerCase().replace(/\s+/g, '_')
}

export function toNumber(value) {
  if (value === '' || value == null) return undefined
  const number = Number(value)
  if (!Number.isFinite(number)) throw new Error('A valid numeric value is required.')
  return number
}
