const statusOptions = ['Active', 'Pending', 'Overdue', 'Paid', 'Draft', 'Completed', 'In progress', 'Closed', 'Unread', 'Read']

function field(name, label, type = 'text', options) {
  return { name, label, type, options, required: type !== 'file' }
}

export const moduleConfigs = {
  properties: {
    title: 'Properties', description: 'Manage property profiles, locations, photos and portfolio records.',
    addLabel: 'Add property', icon: 'building', dataSource: 'supabase', summaries: [
      ['Portfolio', '8 properties'], ['Units', '24 units'], ['Occupancy', '87.5%'], ['Portfolio value', '₦186M'],
    ],
    fields: [field('name', 'Property name'), field('type', 'Property type', 'select', ['Apartment', 'Residential', 'Commercial', 'Mixed use']), field('description', 'Description', 'textarea'), field('address', 'Address'), field('location', 'City / location'), field('buildings', 'Number of buildings', 'number'), field('photos', 'Property photographs', 'file'), field('cover', 'Primary cover image')],
    filters: ['type', 'status'], columns: ['name', 'type', 'location', 'buildings', 'status'],
    records: [
      { id: 'p-1', name: 'Sunrise Apartments', type: 'Apartment', description: 'Modern serviced apartments', address: '14 Adeola Odeku', location: 'Victoria Island, Lagos', buildings: 2, status: 'Active', cover: 'Sunrise exterior' },
      { id: 'p-2', name: 'Palmview Residence', type: 'Residential', description: 'Premium family residence', address: '8 Admiralty Way', location: 'Lekki Phase 1, Lagos', buildings: 1, status: 'Active', cover: 'Palmview entrance' },
      { id: 'p-3', name: 'Cedar Heights', type: 'Mixed use', description: 'Residential and retail complex', address: '20 Isaac John', location: 'Ikeja GRA, Lagos', buildings: 3, status: 'Pending', cover: 'Cedar lobby' },
    ],
  },
  'buildings-units': {
    title: 'Buildings & Units', description: 'Organise buildings and manage unit assignment, rent and occupancy.',
    addLabel: 'Add unit', secondaryAddLabel: 'Add building', icon: 'building', dataSource: 'supabase', summaries: [['Buildings', '12'], ['Units', '24'], ['Occupied', '21'], ['Available', '3']],
    secondaryFields: [field('property', 'Property'), field('building', 'Building name'), field('description', 'Building description', 'textarea')],
    fields: [field('property', 'Property'), field('building', 'Building name'), field('unit', 'Unit number'), field('unitType', 'Unit type', 'select', ['Studio', '1 bedroom', '2 bedroom', '3 bedroom', 'Office']), field('rent', 'Rent amount', 'number'), field('frequency', 'Rent frequency', 'select', ['Monthly', 'Quarterly', 'Yearly']), field('occupancy', 'Occupancy status', 'select', ['Occupied', 'Vacant', 'Maintenance'])],
    filters: ['property', 'occupancy'], columns: ['property', 'building', 'unit', 'unitType', 'rent', 'occupancy'],
    records: [
      { id: 'u-1', property: 'Sunrise Apartments', building: 'Block A', unit: '2B', unitType: '2 bedroom', rent: '240000', frequency: 'Monthly', occupancy: 'Occupied' },
      { id: 'u-2', property: 'Palmview Residence', building: 'Block B', unit: '3A', unitType: '3 bedroom', rent: '360000', frequency: 'Monthly', occupancy: 'Vacant' },
      { id: 'u-3', property: 'Cedar Heights', building: 'West Wing', unit: '1A', unitType: '1 bedroom', rent: '180000', frequency: 'Monthly', occupancy: 'Maintenance' },
    ],
  },
  tenants: {
    title: 'Tenants', description: 'Manage tenant profiles, assignments and invitation status.',
    addLabel: 'Invite tenant', icon: 'users', dataSource: 'supabase', summaries: [['Tenants', '21'], ['Invited', '3'], ['Active leases', '19'], ['Pending invites', '2']],
    fields: [field('name', 'Tenant name'), field('email', 'Email address', 'email'), field('phone', 'Phone number', 'tel'), field('emergency', 'Emergency contact'), field('property', 'Assigned property'), field('unit', 'Assigned unit'), field('invitation', 'Invitation status', 'select', ['Not invited', 'Invited', 'Accepted'])],
    filters: ['property', 'invitation'], columns: ['name', 'email', 'phone', 'property', 'unit', 'invitation'],
    records: [
      { id: 't-1', name: 'Mr. Adeyemi', email: 'adeyemi@example.com', phone: '+234 803 555 0101', emergency: 'Mrs Adeyemi · +234 803 555 0102', property: 'Sunrise Apartments', unit: '2B', invitation: 'Accepted' },
      { id: 't-2', name: 'Lola Martins', email: 'lola@example.com', phone: '+234 802 555 0202', emergency: 'Sam Martins · +234 802 555 0203', property: 'Palmview Residence', unit: '3A', invitation: 'Invited' },
    ],
  },
  leases: {
    title: 'Leases', description: 'Create and monitor leases, renewals, expiry and lease terms.',
    addLabel: 'Create lease', icon: 'file', dataSource: 'supabase', summaries: [['Active leases', '19'], ['Expiring soon', '4'], ['Renewals', '2'], ['Drafts', '1']],
    fields: [field('tenant', 'Tenant'), field('property', 'Property'), field('unit', 'Unit'), field('startDate', 'Start date', 'date'), field('endDate', 'End date', 'date'), field('rent', 'Rent amount', 'number'), field('frequency', 'Payment frequency', 'select', ['Monthly', 'Yearly']), field('deposit', 'Security deposit', 'number'), field('terms', 'Lease terms', 'textarea'), field('status', 'Lease status', 'select', ['Draft', 'Active', 'Expired', 'Terminated', 'Renewed'])],
    filters: ['property', 'status'], columns: ['tenant', 'property', 'unit', 'startDate', 'endDate', 'rent', 'status'],
    records: [
      { id: 'l-1', tenant: 'Mr. Adeyemi', property: 'Sunrise Apartments', unit: '2B', startDate: '2025-01-01', endDate: '2026-12-31', rent: '240000', frequency: 'Monthly', deposit: '240000', terms: 'Standard residential terms', status: 'Active' },
      { id: 'l-2', tenant: 'Lola Martins', property: 'Palmview Residence', unit: '3A', startDate: '2025-03-01', endDate: '2027-02-28', rent: '360000', frequency: 'Monthly', deposit: '360000', terms: 'Renewable annual lease', status: 'Expiring' },
    ],
  },
  'rent-management': {
    title: 'Rent Management', description: 'Generate rent charges, manage due dates and review rent schedules.',
    addLabel: 'Generate rent', icon: 'wallet', summaries: [['Expected', '₦5.8M'], ['Collected', '₦4.2M'], ['Outstanding', '₦1.6M'], ['Overdue', '₦240K']],
    fields: [field('tenant', 'Tenant'), field('property', 'Property'), field('unit', 'Unit'), field('period', 'Rent period', 'month'), field('dueDate', 'Due date', 'date'), field('amount', 'Amount', 'number'), field('status', 'Payment status', 'select', ['Paid', 'Pending', 'Overdue'])],
    filters: ['status', 'property'], columns: ['tenant', 'property', 'unit', 'period', 'dueDate', 'amount', 'status'],
    records: [
      { id: 'r-1', tenant: 'Mr. Adeyemi', property: 'Sunrise Apartments', unit: '2B', period: '2026-12', dueDate: '2026-12-31', amount: '240000', status: 'Overdue' },
      { id: 'r-2', tenant: 'Lola Martins', property: 'Palmview Residence', unit: '3A', period: '2026-12', dueDate: '2026-12-31', amount: '360000', status: 'Pending' },
    ],
  },
  payments: {
    title: 'Payments', description: 'Record payments, verify references and issue receipts.',
    addLabel: 'Record payment', icon: 'payments', summaries: [['This month', '₦4.2M'], ['Verified', '₦3.9M'], ['Pending', '₦300K'], ['Receipts', '18']],
    fields: [field('tenant', 'Tenant'), field('reference', 'Payment reference'), field('amount', 'Amount', 'number'), field('paymentDate', 'Payment date', 'date'), field('method', 'Payment method', 'select', ['Bank transfer', 'Card', 'Cash', 'POS']), field('status', 'Verification status', 'select', ['Pending verification', 'Confirmed', 'Rejected'])],
    filters: ['status', 'method'], columns: ['tenant', 'reference', 'amount', 'paymentDate', 'method', 'status'],
    records: [
      { id: 'py-1', tenant: 'Mr. Johnson', reference: 'RT-PAY-2084', amount: '180000', paymentDate: '2026-12-26', method: 'Bank transfer', status: 'Confirmed' },
      { id: 'py-2', tenant: 'Lola Martins', reference: 'RT-PAY-2085', amount: '360000', paymentDate: '2026-12-25', method: 'Card', status: 'Pending verification' },
    ],
  },
  'rent-intelligence': {
    title: 'Rent Intelligence', description: 'Monitor upcoming rent, overdue balances and lease risk.',
    addLabel: 'Create alert', icon: 'sparkles', summaries: [['Upcoming', '₦1.2M'], ['Overdue', '₦240K'], ['Outstanding', '₦1.6M'], ['Expiring leases', '4']],
    fields: [field('title', 'Alert title'), field('property', 'Property'), field('tenant', 'Tenant'), field('amount', 'Amount', 'number'), field('dueDate', 'Due date', 'date'), field('category', 'Category', 'select', ['Upcoming rent', 'Overdue rent', 'Lease expiry', 'Outstanding balance']), field('status', 'Status', 'select', ['Open', 'Resolved'])],
    filters: ['category', 'status'], columns: ['title', 'property', 'tenant', 'amount', 'dueDate', 'category', 'status'],
    records: [
      { id: 'i-1', title: 'Rent overdue', property: 'Sunrise Apartments', tenant: 'Mr. Adeyemi', amount: '240000', dueDate: '2026-12-24', category: 'Overdue rent', status: 'Open' },
      { id: 'i-2', title: 'Lease expiry in 18 days', property: 'Palmview Residence', tenant: 'Lola Martins', amount: '360000', dueDate: '2027-01-13', category: 'Lease expiry', status: 'Open' },
    ],
  },
  notifications: {
    title: 'Notifications', description: 'Review notification history and control notification preferences.',
    addLabel: 'Create notification', icon: 'bell', summaries: [['Unread', '3'], ['Today', '5'], ['Rent alerts', '2'], ['Preferences', 'On']],
    fields: [field('title', 'Notification title'), field('message', 'Message', 'textarea'), field('category', 'Category', 'select', ['Rent', 'Lease', 'Payment', 'Maintenance', 'System']), field('status', 'Read status', 'select', ['Unread', 'Read'])],
    filters: ['category', 'status'], columns: ['title', 'category', 'message', 'status'],
    records: [
      { id: 'n-1', title: 'Rent overdue', message: 'Mr. Adeyemi has an overdue rent charge.', category: 'Rent', status: 'Unread' },
      { id: 'n-2', title: 'Lease expiring', message: 'Lola Martins lease expires in 18 days.', category: 'Lease', status: 'Unread' },
    ],
  },
  finances: {
    title: 'Finances', description: 'Record income and expenses and review financial summaries.',
    addLabel: 'Record transaction', icon: 'payments', summaries: [['Income', '₦4.2M'], ['Expenses', '₦820K'], ['Net', '₦3.38M'], ['This month', '₦1.1M']],
    fields: [field('description', 'Description'), field('type', 'Transaction type', 'select', ['Income', 'Expense']), field('category', 'Category', 'select', ['Rent', 'Deposit', 'Repairs', 'Utilities', 'Management', 'Other']), field('amount', 'Amount', 'number'), field('date', 'Transaction date', 'date'), field('property', 'Property'), field('status', 'Status', 'select', ['Completed', 'Pending'])],
    filters: ['type', 'category'], columns: ['description', 'type', 'category', 'amount', 'date', 'property', 'status'],
    records: [
      { id: 'f-1', description: 'December rent collection', type: 'Income', category: 'Rent', amount: '180000', date: '2026-12-26', property: 'Sunrise Apartments', status: 'Completed' },
      { id: 'f-2', description: 'Generator maintenance', type: 'Expense', category: 'Repairs', amount: '65000', date: '2026-12-22', property: 'Palmview Residence', status: 'Completed' },
    ],
  },
  maintenance: {
    title: 'Maintenance', description: 'Submit, assign and track maintenance requests.',
    addLabel: 'Submit request', icon: 'wrench', summaries: [['Open', '6'], ['In progress', '3'], ['High priority', '2'], ['Completed', '12']],
    fields: [field('property', 'Property'), field('unit', 'Unit'), field('issue', 'Issue description', 'textarea'), field('priority', 'Priority', 'select', ['Low', 'Medium', 'High', 'Urgent']), field('personnel', 'Assigned personnel'), field('photos', 'Photographs', 'file'), field('status', 'Request status', 'select', ['Open', 'In progress', 'Completed', 'Closed'])],
    filters: ['priority', 'status'], columns: ['property', 'unit', 'issue', 'priority', 'personnel', 'status'],
    records: [
      { id: 'm-1', property: 'Sunrise Apartments', unit: '2B', issue: 'Air conditioner is not cooling', priority: 'High', personnel: 'Ayo Technical', status: 'In progress' },
      { id: 'm-2', property: 'Cedar Heights', unit: '1A', issue: 'Kitchen tap leakage', priority: 'Medium', personnel: 'Unassigned', status: 'Open' },
    ],
  },
  documents: {
    title: 'Documents', description: 'Upload, categorise and securely access related documents.',
    addLabel: 'Upload document', icon: 'file', summaries: [['Documents', '42'], ['Lease files', '18'], ['Tenant files', '12'], ['Expiring', '3']],
    fields: [field('name', 'Document name'), field('category', 'Document category', 'select', ['Lease', 'Tenant ID', 'Property', 'Invoice', 'Receipt', 'Other']), field('relatedTo', 'Related property / tenant / lease'), field('file', 'Document file', 'file'), field('access', 'Access level', 'select', ['Private', 'Team', 'Tenant'])],
    filters: ['category', 'access'], columns: ['name', 'category', 'relatedTo', 'access'],
    records: [
      { id: 'd-1', name: 'Sunrise lease agreement', category: 'Lease', relatedTo: 'Mr. Adeyemi · Lease RT-2084', access: 'Private' },
      { id: 'd-2', name: 'Tenant ID card', category: 'Tenant ID', relatedTo: 'Lola Martins', access: 'Team' },
    ],
  },
  reports: {
    title: 'Reports', description: 'Build export-ready property, rent, payment and expense reports.',
    addLabel: 'Create report', icon: 'reports', summaries: [['Ready reports', '8'], ['This month', '4'], ['Scheduled', '2'], ['Exports', '16']],
    fields: [field('name', 'Report name'), field('type', 'Report type', 'select', ['Property', 'Occupancy', 'Rent collection', 'Outstanding rent', 'Payment', 'Expense', 'Lease']), field('fromDate', 'From date', 'date'), field('toDate', 'To date', 'date'), field('property', 'Property'), field('format', 'Export format', 'select', ['PDF', 'CSV', 'Excel'])],
    filters: ['type', 'format'], columns: ['name', 'type', 'fromDate', 'toDate', 'property', 'format'],
    records: [
      { id: 'rp-1', name: 'December rent collection', type: 'Rent collection', fromDate: '2026-12-01', toDate: '2026-12-31', property: 'All properties', format: 'PDF' },
      { id: 'rp-2', name: 'Occupancy by property', type: 'Occupancy', fromDate: '2026-01-01', toDate: '2026-12-31', property: 'All properties', format: 'Excel' },
    ],
  },
  settings: {
    title: 'Settings', description: 'Manage profile, account, notification and application preferences.',
    addLabel: 'Add preference', icon: 'settings', summaries: [['Profile', 'Complete'], ['Role', 'Landlord'], ['Security', 'Strong'], ['Notifications', 'Custom']],
    fields: [field('name', 'Setting name'), field('category', 'Category', 'select', ['Profile', 'Account', 'Notifications', 'Application', 'Roles']), field('value', 'Value'), field('description', 'Description', 'textarea'), field('enabled', 'Enabled', 'select', ['Yes', 'No'])],
    filters: ['category', 'enabled'], columns: ['name', 'category', 'value', 'enabled'],
    records: [
      { id: 's-1', name: 'Email rent alerts', category: 'Notifications', value: 'Enabled', description: 'Receive rent and overdue alerts by email', enabled: 'Yes' },
      { id: 's-2', name: 'Default currency', category: 'Application', value: 'NGN', description: 'Currency used in reports and rent records', enabled: 'Yes' },
    ],
  },
}

export const allStatusOptions = statusOptions
