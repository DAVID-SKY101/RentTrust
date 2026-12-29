import { expenseService } from './expenseService'
import { leaseService } from './leaseService'
import { maintenanceService } from './maintenanceService'
import { propertyService } from './propertyService'
import { rentService } from './rentService'
import { storageService } from './storageService'
import { unitService } from './unitService'

function monthKey(value) {
  if (!value) return ''
  return String(value).slice(0, 7)
}

function monthLabel(key) {
  if (!key) return ''
  const [year, month] = key.split('-').map(Number)
  return new Intl.DateTimeFormat('en-NG', { month: 'short', year: '2-digit' })
    .format(new Date(Date.UTC(year, month - 1, 1)))
}

export const dashboardService = {
  async load() {
    const [properties, units, charges, expenses, leases, maintenance] = await Promise.all([
      propertyService.list(),
      unitService.list(),
      rentService.list(),
      expenseService.list(),
      leaseService.list(),
      maintenanceService.list(),
    ])

    const occupied = units.filter((unit) => unit.status === 'occupied').length
    const outstanding = charges
      .filter((charge) => ['pending', 'partially_paid', 'overdue'].includes(charge.status))
      .reduce((total, charge) => total + Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0)), 0)
    const collected = charges.reduce((total, charge) => total + Number(charge.amount_paid || 0), 0)
    const expenseTotal = expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0)

    const monthly = new Map()
    charges.forEach((charge) => {
      const key = monthKey(charge.period_start)
      if (!key) return
      const current = monthly.get(key) ?? { month: monthLabel(key), collected: 0, outstanding: 0, expenses: 0 }
      current.collected += Number(charge.amount_paid || 0)
      current.outstanding += Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0))
      monthly.set(key, current)
    })
    expenses.forEach((expense) => {
      const key = monthKey(expense.expense_date)
      if (!key) return
      const current = monthly.get(key) ?? { month: monthLabel(key), collected: 0, outstanding: 0, expenses: 0 }
      current.expenses += Number(expense.amount || 0)
      monthly.set(key, current)
    })

    const now = Date.now()
    const overdueCharges = charges.filter((charge) => charge.status === 'overdue')
    const expiringLeases = leases.filter((lease) => {
      if (lease.status !== 'active') return false
      const end = new Date(`${lease.end_date}T00:00:00`).getTime()
      return end >= now && end <= now + 30 * 86400000
    })
    const openMaintenance = maintenance.filter((request) => ['submitted', 'reviewing', 'assigned', 'in_progress'].includes(request.status))

    const alerts = [
      ...overdueCharges.slice(0, 3).map((charge) => ({
        type: 'danger',
        title: 'Rent overdue',
        detail: charge.profiles?.full_name || 'Tenant',
        time: `${Number(charge.amount || 0) - Number(charge.amount_paid || 0)} outstanding`,
      })),
      ...expiringLeases.slice(0, 2).map((lease) => ({
        type: 'warning',
        title: 'Lease expiring',
        detail: lease.profiles?.full_name || 'Tenant',
        time: `Ends ${lease.end_date}`,
      })),
      ...openMaintenance.slice(0, 2).map((request) => ({
        type: 'success',
        title: 'Maintenance request',
        detail: request.title,
        time: request.status,
      })),
    ].slice(0, 5)

    const propertyRows = await Promise.all(properties.map(async (property) => {
      const propertyUnits = units.filter((unit) => unit.property_id === property.id)
      const propertyOccupied = propertyUnits.filter((unit) => unit.status === 'occupied').length
      const images = property.property_images ?? []
      const cover = images.find((image) => image.is_cover) ?? images[0]
      const imageUrl = cover?.storage_path
        ? await storageService.createSignedUrl('property-images', cover.storage_path)
        : ''
      return {
        id: property.id,
        name: property.name,
        code: property.code,
        location: [property.city, property.state, property.country].filter(Boolean).join(', '),
        units: propertyUnits.length,
        occupied: propertyOccupied,
        status: property.status,
        image: imageUrl,
      }
    }))

    const events = [
      ...charges
        .filter((charge) => charge.due_date && ['pending', 'partially_paid', 'overdue'].includes(charge.status))
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .slice(0, 3)
        .map((charge) => ({
          date: charge.due_date.slice(8, 10),
          month: new Intl.DateTimeFormat('en-NG', { month: 'short' }).format(new Date(`${charge.due_date}T00:00:00`)).toUpperCase(),
          title: 'Rent due',
          detail: charge.profiles?.full_name || 'Tenant',
          tone: 'purple',
        })),
      ...expiringLeases.slice(0, 2).map((lease) => ({
        date: lease.end_date.slice(8, 10),
        month: new Intl.DateTimeFormat('en-NG', { month: 'short' }).format(new Date(`${lease.end_date}T00:00:00`)).toUpperCase(),
        title: 'Lease expiration',
        detail: lease.profiles?.full_name || 'Tenant',
        tone: 'gold',
      })),
    ].slice(0, 5)

    const paidCharges = charges.filter((charge) => charge.status === 'paid').length
    const pendingCharges = charges.filter((charge) => charge.status === 'pending').length
    const partiallyPaidCharges = charges.filter((charge) => charge.status === 'partially_paid').length
    const overdueChargesCount = overdueCharges.length
    const chargeTotal = charges.length || 1

    return {
      kpis: [
        { label: 'Total Properties', value: String(properties.length), change: '', icon: 'building', tone: 'purple' },
        { label: 'Total Units', value: String(units.length), change: '', icon: 'key', tone: 'cyan' },
        { label: 'Occupied Units', value: String(occupied), change: units.length ? `${Math.round((occupied / units.length) * 100)}% occupancy` : '0% occupancy', icon: 'users', tone: 'green' },
        { label: 'Outstanding Rent', value: outstanding.toLocaleString(), change: '', icon: 'wallet', tone: 'gold' },
      ],
      income: [...monthly.values()].sort((a, b) => a.month.localeCompare(b.month)),
      financialSummary: {
        collected,
        outstanding,
        expenses: expenseTotal,
      },
      rentStatus: [
        { name: 'Paid', value: Math.round((paidCharges / chargeTotal) * 100), color: '#20d69a' },
        { name: 'Pending', value: Math.round((pendingCharges / chargeTotal) * 100), color: '#f4bf50' },
        { name: 'Partially paid', value: Math.round((partiallyPaidCharges / chargeTotal) * 100), color: '#35d8ed' },
        { name: 'Overdue', value: Math.round((overdueChargesCount / chargeTotal) * 100), color: '#ff5f75' },
      ],
      alerts,
      properties: propertyRows,
      events,
    }
  },
}
