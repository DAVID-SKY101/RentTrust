import { buildingService } from '../../services/supabase/buildingService'
import { propertyService } from '../../services/supabase/propertyService'
import { tenantService } from '../../services/supabase/tenantService'
import { leaseService } from '../../services/supabase/leaseService'
import { managerInvitationService } from '../../services/supabase/managerInvitationService'
import { unitService } from '../../services/supabase/unitService'
import { organizationService } from '../../services/supabase/organizationService'
import { rentService } from '../../services/supabase/rentService'
import { paymentService } from '../../services/supabase/paymentService'
import { expenseService } from '../../services/supabase/expenseService'
import { maintenanceService } from '../../services/supabase/maintenanceService'
import { notificationService } from '../../services/supabase/notificationService'
import { documentService } from '../../services/supabase/documentService'
import { reportService } from '../../services/supabase/reportService'
import { storageService } from '../../services/supabase/storageService'

function propertyToView(row) {
  const images = row.property_images ?? []
  const cover = images.find((image) => image.is_cover) ?? images[0]
  const buildingCount = Array.isArray(row.buildings)
    ? row.buildings[0]?.count ?? row.buildings.length
    : row.buildings?.count ?? 0
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    type: row.property_type,
    description: row.description ?? '',
    address: row.address,
    location: [row.city, row.state, row.country].filter(Boolean).join(', '),
    buildings: buildingCount,
    status: row.status,
    photos: images.map((image) => image.storage_path).join(', '),
    cover: cover?.storage_path ?? '',
    city: row.city,
    state: row.state,
    country: row.country,
  }
}

function organizationToView(row) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
  }
}

function rentToView(row) {
    return {
      id: row.id,
      kind: 'rent',
      tenant: row.profiles?.full_name ?? '',
      property: row.leases?.properties?.name ?? '',
      unit: row.leases?.units?.unit_number ?? '',
      period: row.period_start?.slice(0, 7) ?? '',
      dueDate: row.due_date,
      amount: row.amount,
      status: row.status,
    }
  }

function paymentToView(row) {
    return {
      id: row.id,
      kind: 'payment',
      tenant: row.profiles?.full_name ?? '',
      property: row.leases?.properties?.name ?? '',
      unit: row.leases?.units?.unit_number ?? '',
      reference: row.payment_reference ?? '',
      amount: row.amount,
      paymentDate: row.paid_at ?? row.created_at,
      method: row.payment_method,
      proofUrl: row.proof_url ?? null,
      rentChargeId: row.rent_charge_id ?? null,
      status: row.status,
    }
  }

function expenseToView(row) {
    return {
      id: row.id,
      kind: 'expense',
      description: row.description ?? '',
      type: 'Expense',
      category: row.category,
      amount: row.amount,
      date: row.expense_date,
      property: row.properties?.name ?? '',
      status: 'Completed',
    }
  }

function incomeToView(row) {
      return {
        id: row.id,
        kind: 'income',
        description: row.payment_reference ?? 'Confirmed payment',
        type: 'Income',
        category: 'Rent',
        amount: row.amount,
        date: row.paid_at ?? row.created_at,
        property: row.leases?.properties?.name ?? '',
        status: 'Completed',
      }
    }

function maintenanceToView(row) {
    return {
      id: row.id,
      kind: 'maintenance',
      property: row.properties?.name ?? '',
      unit: row.units?.unit_number ?? '',
      issue: row.description ?? '',
      priority: row.priority,
      personnel: row.profiles?.full_name ?? '',
      status: row.status,
    }
  }

function notificationToView(row) {
    return {
      id: row.id,
      kind: 'notification',
      title: row.title,
      message: row.message ?? '',
      category: row.category,
      status: row.status,
    }
  }

function documentToView(row) {
    return {
      id: row.id,
      kind: 'document',
      name: row.name,
      category: row.category,
      relatedTo: row.related_to ?? '',
      file: row.storage_path ?? '',
      access: row.access_level,
    }
  }

function reportToView(row) {
    return {
      id: row.id,
      kind: 'report',
      name: row.name,
      type: row.report_type,
      fromDate: row.from_date ?? '',
      toDate: row.to_date ?? '',
      property: row.properties?.name ?? '',
      format: row.export_format,
    }
  }

function buildingToView(row, propertyNames) {
  return {
    id: row.id,
    kind: 'building',
    propertyId: row.property_id,
    property: propertyNames[row.property_id] ?? '',
    building: row.name,
    description: row.description ?? '',
    unit: '',
    unitType: '',
    rent: '',
    occupancy: '',
  }
}

function unitToView(row) {
  return {
    id: row.id,
    kind: 'unit',
    propertyId: row.property_id,
    buildingId: row.building_id,
    property: row.properties?.name ?? '',
    building: row.buildings?.name ?? '',
    unit: row.unit_number,
    unitType: row.unit_type,
    rent: row.rent_amount,
    frequency: row.rent_frequency,
    occupancy: row.status,
  }
}

function tenantDetails(row) {
    const details = Array.isArray(row.tenant_details)
      ? row.tenant_details[0]
      : row.tenant_details
    return details ?? {}
}

function tenantToView(row, assignment) {
    const details = tenantDetails(row)
    return {
      id: row.id,
      kind: 'tenant',
      name: row.full_name ?? '',
      email: '',
      phone: details.phone ?? row.phone ?? '',
      emergency: [details.emergency_contact_name, details.emergency_contact_phone].filter(Boolean).join(' · '),
      property: assignment?.properties?.name ?? '',
      unit: assignment?.units?.unit_number ?? '',
      invitation: 'Accepted',
    }
}

function invitationToView(row, propertyNames, unitNumbers) {
    return {
      id: row.id,
      kind: 'invitation',
      propertyId: row.property_id,
      unitId: row.unit_id,
      name: row.invited_email,
      email: row.invited_email,
      phone: '',
      emergency: '',
      property: propertyNames[row.property_id] ?? '',
      unit: unitNumbers[row.unit_id] ?? '',
      invitation: row.status,
    }
}

function leaseStatusForView(row) {
    if (row.status === 'active') {
      const end = new Date(`${row.end_date}T00:00:00`)
      const days = Math.ceil((end - new Date()) / 86400000)
      if (days >= 0 && days <= 30) return 'Expiring'
    }
    return {
      draft: 'Draft',
      active: 'Active',
      expired: 'Expired',
      terminated: 'Terminated',
      renewed: 'Renewed',
    }[row.status] ?? row.status
}

function leaseToView(row) {
    return {
      id: row.id,
      kind: 'lease',
      propertyId: row.property_id,
      unitId: row.unit_id,
      tenantId: row.tenant_id,
      tenant: row.profiles?.full_name ?? '',
      property: row.properties?.name ?? '',
      unit: row.units?.unit_number ?? '',
      startDate: row.start_date,
      endDate: row.end_date,
      rent: row.rent_amount,
      frequency: row.rent_frequency,
      deposit: row.security_deposit,
      terms: row.terms ?? '',
      status: leaseStatusForView(row),
    }
}

function leaseStatusForDatabase(status) {
    const value = String(status ?? 'draft').toLowerCase()
    return value === 'expiring' ? 'active' : value
}

function permissionsForDatabase(value) {
  const permissions = {
    'Tenant and maintenance': {
      manage_properties: false,
      manage_tenants: true,
      manage_leases: false,
      manage_finances: false,
      manage_maintenance: true,
    },
    'Full property management': {
      manage_properties: true,
      manage_tenants: true,
      manage_leases: true,
      manage_finances: true,
      manage_maintenance: true,
    },
    'Finance only': {
      manage_properties: false,
      manage_tenants: false,
      manage_leases: false,
      manage_finances: true,
      manage_maintenance: false,
    },
  }
  return permissions[value] ?? permissions['Tenant and maintenance']
}

function permissionsForView(value) {
  if (!value) return ''
  if (value.manage_properties && value.manage_tenants && value.manage_leases && value.manage_finances && value.manage_maintenance) {
    return 'Full property management'
  }
  if (value.manage_finances && !value.manage_tenants && !value.manage_maintenance) return 'Finance only'
  return 'Tenant and maintenance'
}

function managerInvitationToView(row, propertyName) {
  return {
    id: row.id,
    kind: 'manager-invitation',
    propertyId: row.property_id,
    property: propertyName ?? '',
    email: row.invited_email,
    permissions: permissionsForView(row.permissions),
    status: row.status,
  }
}

async function resolvePropertyId(propertyName) {
  const properties = await propertyService.list()
  const property = properties.find((item) => item.name === propertyName)
  if (!property) throw new Error('Select a valid property.')
  return property.id
}

async function resolveBuildingId(propertyId, buildingName) {
  if (!buildingName) return null
  const building = await buildingService.findByName(propertyId, buildingName)
  if (!building) throw new Error('Select a valid building for this property.')
  return building.id
}

async function resolveUnitId(propertyId, unitNumber) {
  const units = await unitService.list(propertyId)
  const unit = units.find((item) => item.unit_number === unitNumber)
  if (!unit) throw new Error('Select a valid unit for this property.')
  return unit.id
}

async function resolveTenantId(tenantName) {
  const tenants = await tenantService.list()
  const tenant = tenants.find((item) => item.full_name === tenantName)
  if (!tenant) throw new Error('Select a valid tenant profile.')
  return tenant.id
}

async function resolveLeaseId(propertyName, unitNumber, tenantName) {
  const leases = await leaseService.list()
  const lease = leases.find((item) =>
    item.properties?.name === propertyName
    && item.units?.unit_number === unitNumber
    && item.profiles?.full_name === tenantName,
  )
  if (!lease) throw new Error('Select a valid lease for this property, unit and tenant.')
  return lease.id
}

async function resolveRentChargeId(propertyName, unitNumber, tenantName) {
  const charges = await rentService.list()
  const charge = charges.find((item) =>
    item.leases?.properties?.name === propertyName
    && item.leases?.units?.unit_number === unitNumber
    && item.profiles?.full_name === tenantName
    && ['pending', 'partially_paid', 'overdue'].includes(item.status),
  )
  if (!charge) throw new Error('No open rent charge was found for this lease.')
  return charge.id
}

function periodDates(period) {
  if (!period) return {}
  const [year, month] = period.split('-').map(Number)
  if (!year || !month || month < 1 || month > 12) throw new Error('Enter a valid rent period.')
  const end = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return {
    periodStart: `${period}-01`,
    periodEnd: `${period}-${String(end).padStart(2, '0')}`,
  }
}

  async function uploadPropertyImages(propertyId, files, coverName) {
    if (!files?.length) return
    for (const [index, file] of files.entries()) {
      const storagePath = await storageService.upload(file, 'property-images', `properties/${propertyId}`)
      await propertyService.createImage({
        propertyId,
        storagePath,
        caption: file.name,
        isCover: file.name === coverName || (!coverName && index === 0),
      })
    }
  }

async function invitationTokenHash() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export const realDataService = {
  async list(slug) {
    if (slug === 'properties') {
      return (await propertyService.list()).map(propertyToView)
    }
    if (slug === 'buildings-units') {
      const [properties, buildings, units] = await Promise.all([
        propertyService.list(),
        buildingService.list(),
        unitService.list(),
      ])
      const propertyNames = Object.fromEntries(properties.map((property) => [property.id, property.name]))
      return [
        ...buildings.map((building) => buildingToView(building, propertyNames)),
        ...units.map(unitToView),
      ]
    }
    if (slug === 'tenants') {
      const [profiles, invitations, properties, units] = await Promise.all([
        tenantService.list(),
        tenantService.listInvitations(),
        propertyService.list(),
        unitService.list(),
      ])
      const assignments = await Promise.all(profiles.map((profile) => tenantService.listAssignments(profile.id)))
      const propertyNames = Object.fromEntries(properties.map((property) => [property.id, property.name]))
      const unitNumbers = Object.fromEntries(units.map((unit) => [unit.id, unit.unit_number]))
      return [
        ...profiles.map((profile, index) => tenantToView(profile, assignments[index]?.[0])),
        ...invitations.map((invitation) => invitationToView(invitation, propertyNames, unitNumbers)),
      ]
    }
    if (slug === 'leases') {
      return (await leaseService.list()).map(leaseToView)
    }
    if (slug === 'manager-invitations') {
      const [invitations, properties] = await Promise.all([
        managerInvitationService.list(),
        propertyService.list(),
      ])
      const propertyNames = Object.fromEntries(properties.map((property) => [property.id, property.name]))
      return invitations.map((invitation) => managerInvitationToView(invitation, propertyNames[invitation.property_id]))
    }
    if (slug === 'rent-management') {
      return (await rentService.list()).map(rentToView)
    }
    if (slug === 'payments') {
      return (await paymentService.list()).map(paymentToView)
    }
    if (slug === 'rent-intelligence') {
      const [charges, units] = await Promise.all([
        rentService.list(),
        unitService.list(),
      ])
      const occupied = units.filter((unit) => unit.status === 'occupied').length
      const occupancyRate = units.length ? Math.round((occupied / units.length) * 100) : 0
      const amountDue = charges.reduce((total, charge) => total + Number(charge.amount || 0), 0)
      const amountPaid = charges.reduce((total, charge) => total + Number(charge.amount_paid || 0), 0)
      const collectionRate = amountDue ? Math.round((amountPaid / amountDue) * 100) : 0
      const outstanding = charges
        .filter((charge) => ['pending', 'partially_paid', 'overdue'].includes(charge.status))
        .reduce((total, charge) => total + Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0)), 0)
      const overdue = charges
        .filter((charge) => charge.status === 'overdue')
        .reduce((total, charge) => total + Math.max(0, Number(charge.amount || 0) - Number(charge.amount_paid || 0)), 0)
      return [
        { id: 'occupancy', title: 'Occupancy', value: `${occupancyRate}%`, detail: `${occupied} of ${units.length} units occupied` },
        { id: 'collection', title: 'Collection rate', value: `${collectionRate}%`, detail: `${amountPaid.toLocaleString()} collected of ${amountDue.toLocaleString()}` },
        { id: 'outstanding', title: 'Outstanding rent', value: outstanding.toLocaleString(), detail: `${charges.filter((charge) => ['pending', 'partially_paid', 'overdue'].includes(charge.status)).length} open rent charges` },
        { id: 'overdue', title: 'Overdue rent', value: overdue.toLocaleString(), detail: `${charges.filter((charge) => charge.status === 'overdue').length} overdue rent charges` },
      ]
    }
    if (slug === 'finances') {
      const [expenses, payments] = await Promise.all([
        expenseService.list(),
        paymentService.list(),
      ])
      return [
        ...expenses.map(expenseToView),
        ...payments.filter((payment) => payment.status === 'confirmed').map(incomeToView),
      ]
    }
    if (slug === 'maintenance') {
      return (await maintenanceService.list()).map(maintenanceToView)
    }
    if (slug === 'notifications') {
      return (await notificationService.list()).map(notificationToView)
    }
    if (slug === 'documents') {
      return (await documentService.list()).map(documentToView)
    }
    if (slug === 'reports') {
      return (await reportService.list()).map(reportToView)
    }
    if (slug === 'settings') {
      return (await organizationService.list()).map(organizationToView)
    }
    throw new Error(`No Supabase service is configured for ${slug}.`)
  },

  async create(slug, values, kind, files) {
    if (slug === 'properties') {
      const property = await propertyService.create(values)
      await uploadPropertyImages(property.id, files, values.cover)
      return propertyToView(await propertyService.get(property.id))
    }
    if (slug === 'buildings-units' && kind === 'building') {
      const propertyId = await resolvePropertyId(values.property)
      return buildingToView(await buildingService.create({
        propertyId,
        name: values.building,
        description: values.description,
      }), { [propertyId]: values.property })
    }
    if (slug === 'buildings-units') {
      const propertyId = await resolvePropertyId(values.property)
      return unitToView(await unitService.create({
        propertyId,
        buildingName: values.building,
        unitNumber: values.unit,
        unitType: values.unitType,
        rentAmount: values.rent,
        rentFrequency: values.frequency,
        status: values.occupancy,
      }))
    }
    if (slug === 'tenants') {
      const propertyId = await resolvePropertyId(values.property)
      const unitId = values.unit ? await resolveUnitId(propertyId, values.unit) : null
      const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString()
      const invitation = await tenantService.invite({
        propertyId,
        unitId,
        email: values.email,
        tokenHash: await invitationTokenHash(),
        expiresAt,
      })
      return invitationToView(
        invitation,
        { [propertyId]: values.property },
        unitId ? { [unitId]: values.unit } : {},
      )
    }
    if (slug === 'leases') {
      const propertyId = await resolvePropertyId(values.property)
      const unitId = await resolveUnitId(propertyId, values.unit)
      const tenantId = await resolveTenantId(values.tenant)
      return leaseToView(await leaseService.create({
        propertyId,
        unitId,
        tenantId,
        startDate: values.startDate,
        endDate: values.endDate,
        rentAmount: values.rent,
        rentFrequency: values.frequency,
        securityDeposit: values.deposit,
        terms: values.terms,
        status: leaseStatusForDatabase(values.status),
      }))
    }
    if (slug === 'manager-invitations') {
      const propertyId = await resolvePropertyId(values.property)
      const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString()
      const invitation = await managerInvitationService.create({
        propertyId,
        email: values.email,
        tokenHash: await invitationTokenHash(),
        permissions: permissionsForDatabase(values.permissions),
        expiresAt,
      })
      return managerInvitationToView(invitation, values.property)
    }
    if (slug === 'rent-management') {
      const leaseId = await resolveLeaseId(values.property, values.unit, values.tenant)
      const dates = periodDates(values.period)
      await rentService.generate({
        leaseId,
        periodStart: dates.periodStart,
        periodEnd: dates.periodEnd,
        dueDate: values.dueDate,
      })
      const generated = (await rentService.list()).find((charge) =>
        charge.lease_id === leaseId
        && charge.due_date === values.dueDate,
      )
      if (!generated) throw new Error('The rent charge was generated but could not be loaded.')
      return rentToView(generated)
    }
    if (slug === 'payments') {
      const leaseId = await resolveLeaseId(values.property, values.unit, values.tenant)
      return paymentToView(await paymentService.createPending({
        leaseId,
        amount: values.amount,
        paymentReference: values.reference,
        paymentDate: values.paymentDate,
        paymentMethod: values.method,
      }))
    }
    if (slug === 'finances') {
      const propertyId = await resolvePropertyId(values.property)
      return expenseToView(await expenseService.create({
        propertyId,
        category: values.category,
        description: values.description,
        amount: values.amount,
        date: values.date,
      }))
    }
    if (slug === 'maintenance') {
      const propertyId = await resolvePropertyId(values.property)
      const unitId = values.unit ? await resolveUnitId(propertyId, values.unit) : null
      return maintenanceToView(await maintenanceService.create({
        propertyId,
        unitId,
        issue: values.issue,
        priority: values.priority,
        status: values.status,
      }))
    }
    if (slug === 'notifications') {
      return notificationToView(await notificationService.create(values))
    }
    if (slug === 'documents') {
      if (!files?.length) throw new Error('Select a document file to upload.')
      const storagePath = await storageService.upload(files[0], 'documents', 'documents')
      return documentToView(await documentService.create({
        name: values.name,
        category: values.category,
        relatedTo: values.relatedTo,
        storagePath,
        access: values.access,
      }))
    }
    if (slug === 'reports') {
      const propertyId = values.property && values.property !== 'All properties'
        ? await resolvePropertyId(values.property)
        : null
      return reportToView(await reportService.create({
        ...values,
        propertyId,
      }))
    }
    if (slug === 'settings') {
      return organizationToView(await organizationService.create(values))
    }
    throw new Error(`No Supabase create service is configured for ${slug}.`)
  },

  async update(slug, id, values, selected, files) {
    if (slug === 'properties') {
      await propertyService.update(id, {
        ...selected,
        ...values,
        propertyType: values.type,
        location: values.location,
        city: values.location,
        state: selected.state,
        country: selected.country,
      })
      await uploadPropertyImages(id, files, values.cover)
      return propertyToView(await propertyService.get(id))
    }
    if (slug === 'buildings-units' && selected?.kind === 'building') {
      return buildingToView(await buildingService.update(id, {
        propertyId: selected.propertyId,
        name: values.building,
        description: values.description,
      }), { [selected.propertyId]: values.property })
    }
    if (slug === 'buildings-units') {
      const propertyId = await resolvePropertyId(values.property)
      const buildingId = await resolveBuildingId(propertyId, values.building)
      const updated = await unitService.update(id, {
        propertyId,
        buildingId,
        unitNumber: values.unit,
        unitType: values.unitType,
        rentAmount: values.rent,
        rentFrequency: values.frequency,
        status: values.occupancy,
      })
      return {
        ...unitToView(updated),
        property: values.property,
        building: values.building,
      }
    }
    if (slug === 'tenants' && selected?.kind === 'invitation') {
      return invitationToView(await tenantService.updateInvitation(id, {
        status: String(values.invitation ?? 'pending').toLowerCase(),
      }), { [selected.propertyId]: values.property }, selected.unitId ? { [selected.unitId]: values.unit } : {})
    }
    if (slug === 'tenants') {
      await tenantService.update(id, values)
      return {
        ...selected,
        ...values,
        kind: 'tenant',
        name: values.name,
        email: selected.email,
        invitation: 'Accepted',
      }
    }
    if (slug === 'leases') {
      const propertyId = await resolvePropertyId(values.property)
      const unitId = await resolveUnitId(propertyId, values.unit)
      const tenantId = await resolveTenantId(values.tenant)
      return leaseToView(await leaseService.update(id, {
        propertyId,
        unitId,
        tenantId,
        startDate: values.startDate,
        endDate: values.endDate,
        rentAmount: values.rent,
        rentFrequency: values.frequency,
        securityDeposit: values.deposit,
        terms: values.terms,
        status: leaseStatusForDatabase(values.status),
      }))
    }
    if (slug === 'manager-invitations') {
      const invitation = await managerInvitationService.update(id, {
        status: values.status,
      })
      return managerInvitationToView(invitation, values.property)
    }
    if (slug === 'rent-management') {
      const leaseId = await resolveLeaseId(values.property, values.unit, values.tenant)
      const tenantId = await resolveTenantId(values.tenant)
      const dates = periodDates(values.period)
      return rentToView(await rentService.update(id, {
        leaseId,
        tenantId,
        amount: values.amount,
        dueDate: values.dueDate,
        periodStart: dates.periodStart,
        periodEnd: dates.periodEnd,
        status: values.status,
      }))
    }
    if (slug === 'payments') {
      const status = String(values.status ?? '').toLowerCase()
      if (status === 'confirmed' || status === 'rejected') {
        const existing = await paymentService.get(id)
        if (existing.rent_charge_id) {
          await paymentService.reviewRentPayment(id, status === 'confirmed')
        } else if (status === 'confirmed') {
          await paymentService.confirm(id)
          const rentChargeId = await resolveRentChargeId(
            selected?.property,
            selected?.unit,
            selected?.tenant,
          )
          await paymentService.allocate({ paymentId: id, rentChargeId, amount: values.amount })
        } else {
          await paymentService.reject(id)
        }
      }
      const payment = await paymentService.get(id)
      return paymentToView(payment)
    }
    if (slug === 'finances') {
      const propertyId = await resolvePropertyId(values.property)
      return expenseToView(await expenseService.update(id, {
        propertyId,
        category: values.category,
        description: values.description,
        amount: values.amount,
        date: values.date,
      }))
    }
    if (slug === 'maintenance') {
      const propertyId = await resolvePropertyId(values.property)
      const unitId = values.unit ? await resolveUnitId(propertyId, values.unit) : null
      return maintenanceToView(await maintenanceService.update(id, {
        propertyId,
        unitId,
        issue: values.issue,
        priority: values.priority,
        status: values.status,
      }))
    }
    if (slug === 'notifications') {
      return notificationToView(await notificationService.update(id, values))
    }
    if (slug === 'documents') {
      return documentToView(await documentService.update(id, {
        name: values.name,
        category: values.category,
        relatedTo: values.relatedTo,
        storagePath: values.file,
        access: values.access,
      }))
    }
    if (slug === 'reports') {
      const propertyId = values.property && values.property !== 'All properties'
        ? await resolvePropertyId(values.property)
        : null
      return reportToView(await reportService.update(id, {
        ...values,
        propertyId,
      }))
    }
    if (slug === 'settings') {
      return organizationToView(await organizationService.update(id, values))
    }
    throw new Error(`No Supabase update service is configured for ${slug}.`)
  },

  async remove(slug, id, kind) {
    if (slug === 'properties') return propertyService.remove(id)
    if (slug === 'buildings-units' && kind === 'building') return buildingService.remove(id)
    if (slug === 'buildings-units') return unitService.remove(id)
    if (slug === 'tenants' && kind === 'invitation') return tenantService.revokeInvitation(id)
    if (slug === 'tenants') throw new Error('Tenant profiles cannot be deleted by this RLS policy.')
    if (slug === 'leases') return leaseService.remove(id)
    if (slug === 'manager-invitations') return managerInvitationService.revoke(id)
    if (slug === 'rent-management') return rentService.remove(id)
    if (slug === 'payments') throw new Error('Payment records cannot be deleted after they have been reported.')
    if (slug === 'finances') return expenseService.remove(id)
    if (slug === 'maintenance') return maintenanceService.remove(id)
    if (slug === 'notifications') return notificationService.remove(id)
    if (slug === 'documents') return documentService.remove(id)
    if (slug === 'reports') return reportService.remove(id)
    if (slug === 'settings') throw new Error('Organisation records cannot be deleted by this RLS policy.')
    throw new Error(`No Supabase delete service is configured for ${slug}.`)
  },
}
