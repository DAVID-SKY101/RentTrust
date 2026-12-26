const PREFIX = 'renttrust-demo-v1'

function read(slug, fallback) {
  try {
    const value = localStorage.getItem(`${PREFIX}:${slug}`)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function write(slug, records) {
  localStorage.setItem(`${PREFIX}:${slug}`, JSON.stringify(records))
}

export const demoService = {
  async list(slug, fallback) {
    await new Promise((resolve) => setTimeout(resolve, 220))
    return read(slug, fallback)
  },
  async create(slug, fallback, values) {
    await new Promise((resolve) => setTimeout(resolve, 380))
    const records = read(slug, fallback)
    const record = { ...values, id: `${slug}-${Date.now()}`, createdAt: new Date().toISOString() }
    write(slug, [record, ...records])
    return record
  },
  async update(slug, fallback, id, values) {
    await new Promise((resolve) => setTimeout(resolve, 380))
    const records = read(slug, fallback)
    const updated = records.map((record) => record.id === id ? { ...record, ...values } : record)
    write(slug, updated)
    return updated.find((record) => record.id === id)
  },
  async remove(slug, fallback, id) {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const records = read(slug, fallback)
    write(slug, records.filter((record) => record.id !== id))
  },
}
