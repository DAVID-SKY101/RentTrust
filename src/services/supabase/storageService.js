import { requireData, requireUser, supabase } from './base'

export const storageService = {
  async upload(file, bucket, folder) {
    const user = await requireUser()
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${user.id}/${folder}/${crypto.randomUUID()}-${safeName}`
    const result = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    })
    requireData(result)
    return path
  },

  async createSignedUrl(bucket, path, expiresIn = 60 * 60) {
    if (!path) return ''
    const result = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn)
    return requireData(result).signedUrl
  },
}
