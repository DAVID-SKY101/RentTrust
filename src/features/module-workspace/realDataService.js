import { buildingService } from '../../services/supabase/buildingService'
import { propertyService } from '../../services/supabase/propertyService'
import { tenantService } from '../../services/supabase/tenantService'
import { leaseService } from '../../services/supabase/leaseService'
import { unitService } from '../../services/supabase/unitService'

function propertyToView(row) {
  const images = row.property_images ?? []
  const cover = images.find((image) => image.is_cover) ?? images[0]
  const buildingCount = Array.isArray(row.buildings)
    ? row.buildings[0]?.count ?? row.buildings.length
    : row.buildings?.count ?? 0
  return {
    id: row.id,
    name: row.name,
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
    throw new Error(`No Supabase service is configured for ${slug}.`)
  },

  async create(slug, values, kind) {
    if (slug === 'properties') {
      return propertyToView(await propertyService.create(values))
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
    throw new Error(`No Supabase create service is configured for ${slug}.`)
  },

  async update(slug, id, values, selected) {
    if (slug === 'properties') {
      return propertyToView(await propertyService.update(id, {
        ...selected,
        ...values,
        propertyType: values.type,
        location: values.location,
        city: values.location,
        state: selected.state,
        country: selected.country,
      }))
    }
    if (slug === 'buildings-units' && selected?.kind === 'building') {
      return buildingToView(await buildingService.update(id, {
        name: values.building,
        description: values.description,
      }), { [selected.propertyId]: values.property })
    }
    if (slug === 'buildings-units') {
      const buildingId = await resolveBuildingId(selected.propertyId, values.building)
      return unitToView(await unitService.update(id, {
        propertyId: selected.propertyId,
        buildingId,
        unitNumber: values.unit,
        unitType: values.unitType,
        rentAmount: values.rent,
        rentFrequency: values.frequency,
        status: values.occupancy,
      }))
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
    throw new Error(`No Supabase update service is configured for ${slug}.`)
  },

  async remove(slug, id, kind) {
    if (slug === 'properties') return propertyService.remove(id)
    if (slug === 'buildings-units' && kind === 'building') return buildingService.remove(id)
    if (slug === 'buildings-units') return unitService.remove(id)
    if (slug === 'tenants' && kind === 'invitation') return tenantService.revokeInvitation(id)
    if (slug === 'tenants') throw new Error('Tenant profiles cannot be deleted by this RLS policy.')
    if (slug === 'leases') return leaseService.remove(id)
    throw new Error(`No Supabase delete service is configured for ${slug}.`)
  },
}
