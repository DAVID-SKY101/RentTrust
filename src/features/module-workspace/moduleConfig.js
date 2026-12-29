const statusOptions = ['Active', 'Pending', 'Overdue', 'Paid', 'Draft', 'Completed', 'In progress', 'Closed', 'Unread', 'Read']

function field(name, label, type = 'text', options, required = type !== 'file', readOnly = false) {
  return { name, label, type, options, required, readOnly }
}

export const moduleConfigs = {
  properties: {
    title: 'Properties', description: 'Manage property profiles, locations, photos and portfolio records.',
    addLabel: 'Add property', icon: 'building', dataSource: 'supabase', summaries: [],
    fields: [field('name', 'Property name'), field('code', 'Property code', 'text', undefined, false, true), field('type', 'Property type', 'select', ['Apartment', 'Residential', 'Commercial', 'Mixed use']), field('description', 'Description', 'textarea'), field('address', 'Address'), field('location', 'City / location'), field('buildings', 'Number of buildings', 'number'), field('photos', 'Property photographs', 'file'), field('cover', 'Primary cover image')],
    filters: ['type', 'status'], columns: ['name', 'code', 'type', 'location', 'buildings', 'status'],
    records: [],
  },
  'buildings-units': {
    title: 'Buildings & Units', description: 'Organise buildings and manage unit assignment, rent and occupancy.',
    addLabel: 'Add unit', secondaryAddLabel: 'Add building', icon: 'building', dataSource: 'supabase', summaries: [],
    secondaryFields: [field('property', 'Property'), field('building', 'Building name'), field('description', 'Building description', 'textarea')],
    fields: [field('property', 'Property'), field('building', 'Building name'), field('unit', 'Unit number'), field('unitType', 'Unit type', 'select', ['Studio', '1 bedroom', '2 bedroom', '3 bedroom', 'Office']), field('rent', 'Rent amount', 'number'), field('frequency', 'Rent frequency', 'select', ['Monthly', 'Yearly']), field('occupancy', 'Occupancy status', 'select', ['Occupied', 'Vacant', 'Maintenance', 'Inactive'])],
    filters: ['property', 'occupancy'], columns: ['property', 'building', 'unit', 'unitType', 'rent', 'occupancy'],
    records: [],
  },
  tenants: {
    title: 'Tenants', description: 'Manage approved tenant profiles. New tenants sign up with your landlord code and appear in Tenant approvals.',
    addLabel: '', icon: 'users', dataSource: 'supabase', summaries: [],
    fields: [field('name', 'Tenant name', 'text', undefined, false), field('email', 'Email address', 'email'), field('phone', 'Phone number', 'tel', undefined, false), field('emergency', 'Emergency contact', 'text', undefined, false), field('property', 'Assigned property'), field('unit', 'Assigned unit'), field('invitation', 'Invitation status', 'select', ['Pending', 'Accepted', 'Expired', 'Revoked'], false)],
    filters: ['property', 'invitation'], columns: ['name', 'email', 'phone', 'property', 'unit', 'invitation'],
    records: [],
  },
  leases: {
    title: 'Leases', description: 'Create and monitor leases, renewals, expiry and lease terms.',
    addLabel: 'Create lease', icon: 'file', dataSource: 'supabase', summaries: [],
    fields: [field('tenant', 'Tenant'), field('property', 'Property'), field('unit', 'Unit'), field('startDate', 'Start date', 'date'), field('endDate', 'End date', 'date'), field('rent', 'Rent amount', 'number'), field('frequency', 'Payment frequency', 'select', ['Monthly', 'Yearly']), field('deposit', 'Security deposit', 'number'), field('terms', 'Lease terms', 'textarea'), field('status', 'Lease status', 'select', ['Draft', 'Active', 'Expired', 'Terminated', 'Renewed'])],
    filters: ['property', 'status'], columns: ['tenant', 'property', 'unit', 'startDate', 'endDate', 'rent', 'status'],
    records: [],
  },
  'manager-invitations': {
    title: 'Manager Invitations', description: 'Invite property managers and assign property permissions.',
    addLabel: 'Invite manager', icon: 'users', dataSource: 'supabase', summaries: [],
    fields: [field('property', 'Property'), field('email', 'Email address', 'email'), field('permissions', 'Permissions', 'select', ['Tenant and maintenance', 'Full property management', 'Finance only']), field('status', 'Invitation status', 'select', ['Pending', 'Expired', 'Revoked'], false)],
    filters: ['property', 'status'], columns: ['property', 'email', 'permissions', 'status'],
    records: [],
  },
  'rent-management': {
    title: 'Rent Management', description: 'Generate rent charges, manage due dates and review rent schedules.', dataSource: 'supabase',
    addLabel: 'Generate rent', icon: 'wallet', summaries: [],
    fields: [field('tenant', 'Tenant'), field('property', 'Property'), field('unit', 'Unit'), field('period', 'Rent period', 'month'), field('dueDate', 'Due date', 'date'), field('amount', 'Amount', 'number'), field('status', 'Payment status', 'select', ['Paid', 'Pending', 'Overdue'])],
    filters: ['status', 'property'], columns: ['tenant', 'property', 'unit', 'period', 'dueDate', 'amount', 'status'],
    records: [],
  },
  payments: {
    title: 'Payments', description: 'Record payments, verify references and issue receipts.', dataSource: 'supabase', allowDelete: false,
    addLabel: 'Record payment', icon: 'payments', summaries: [],
    fields: [field('tenant', 'Tenant'), field('property', 'Property'), field('unit', 'Unit'), field('reference', 'Payment reference'), field('amount', 'Amount', 'number'), field('paymentDate', 'Payment date', 'date'), field('method', 'Payment method', 'select', ['Bank transfer', 'Card', 'Cash', 'POS']), field('status', 'Verification status', 'select', ['Pending', 'Confirmed', 'Rejected']), field('proof', 'Receipt or picture', 'text', undefined, false, true)],
    filters: ['status', 'method'], columns: ['tenant', 'reference', 'amount', 'paymentDate', 'method', 'status'],
    records: [],
  },
  'rent-intelligence': {
    title: 'Rent Intelligence', description: 'Monitor upcoming rent, overdue balances and lease risk.', dataSource: 'supabase', readOnly: true,
    addLabel: 'Create alert', icon: 'sparkles', summaries: [],
    fields: [field('title', 'Metric'), field('value', 'Value'), field('detail', 'Detail')],
    filters: [], columns: ['title', 'value', 'detail'],
    records: [],
  },
  notifications: {
    title: 'Notifications', description: 'Review notification history and control notification preferences.', dataSource: 'supabase',
    addLabel: 'Create notification', icon: 'bell', summaries: [],
    fields: [field('title', 'Notification title'), field('message', 'Message', 'textarea'), field('category', 'Category', 'select', ['Rent', 'Lease', 'Payment', 'Maintenance', 'System']), field('status', 'Read status', 'select', ['Unread', 'Read'])],
    filters: ['category', 'status'], columns: ['title', 'category', 'message', 'status'],
    records: [],
  },
  finances: {
    title: 'Finances', description: 'Record income and expenses and review financial summaries.', dataSource: 'supabase',
    addLabel: 'Record transaction', icon: 'payments', summaries: [],
    fields: [field('description', 'Description'), field('type', 'Transaction type', 'select', ['Expense']), field('category', 'Category', 'select', ['Repairs', 'Utilities', 'Management', 'Other']), field('amount', 'Amount', 'number'), field('date', 'Transaction date', 'date'), field('property', 'Property'), field('status', 'Status', 'select', ['Completed'])],
    filters: ['type', 'category'], columns: ['description', 'type', 'category', 'amount', 'date', 'property', 'status'],
    records: [],
  },
  maintenance: {
    title: 'Maintenance', description: 'Submit, assign and track maintenance requests.', dataSource: 'supabase',
    addLabel: 'Submit request', icon: 'wrench', summaries: [],
    fields: [field('property', 'Property'), field('unit', 'Unit'), field('issue', 'Issue description', 'textarea'), field('priority', 'Priority', 'select', ['Low', 'Medium', 'High', 'Urgent']), field('personnel', 'Assigned personnel'), field('photos', 'Photographs', 'file'), field('status', 'Request status', 'select', ['Open', 'In progress', 'Completed', 'Closed'])],
    filters: ['priority', 'status'], columns: ['property', 'unit', 'issue', 'priority', 'personnel', 'status'],
    records: [],
  },
  documents: {
    title: 'Documents', description: 'Upload, categorise and securely access related documents.', dataSource: 'supabase',
    addLabel: 'Upload document', icon: 'file', summaries: [],
    fields: [field('name', 'Document name'), field('category', 'Document category', 'select', ['Lease', 'Tenant ID', 'Property', 'Invoice', 'Receipt', 'Other']), field('relatedTo', 'Related property / tenant / lease'), field('file', 'Document file', 'file', undefined, true), field('access', 'Access level', 'select', ['Private', 'Team', 'Tenant'])],
    filters: ['category', 'access'], columns: ['name', 'category', 'relatedTo', 'access'],
    records: [],
  },
  reports: {
    title: 'Reports', description: 'Build export-ready property, rent, payment and expense reports.', dataSource: 'supabase',
    addLabel: 'Create report', icon: 'reports', summaries: [],
    fields: [field('name', 'Report name'), field('type', 'Report type', 'select', ['Property', 'Occupancy', 'Rent collection', 'Outstanding rent', 'Payment', 'Expense', 'Lease']), field('fromDate', 'From date', 'date'), field('toDate', 'To date', 'date'), field('property', 'Property'), field('format', 'Export format', 'select', ['PDF', 'CSV', 'Excel'])],
    filters: ['type', 'format'], columns: ['name', 'type', 'fromDate', 'toDate', 'property', 'format'],
    records: [],
  },
  settings: {
    title: 'Settings', description: 'Manage organisation details, profile, account and application preferences.', dataSource: 'supabase', allowDelete: false,
    addLabel: 'Create organisation', icon: 'settings', summaries: [],
    fields: [field('name', 'Organisation name'), field('code', 'Organisation code', 'text', undefined, false, true), field('description', 'Organisation description', 'textarea', undefined, false), field('email', 'Organisation email', 'email', undefined, false), field('phone', 'Phone number', 'tel', undefined, false), field('address', 'Organisation address', 'textarea', undefined, false)],
    filters: [], columns: ['name', 'code', 'email', 'phone'],
    records: [],
  },
}

export const allStatusOptions = statusOptions
