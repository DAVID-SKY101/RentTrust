export const demoDashboardData = {
  kpis: [
    { label: 'Total Properties', value: '8', change: '+1 this month', icon: 'building', tone: 'purple' },
    { label: 'Total Units', value: '24', change: '+2 this month', icon: 'key', tone: 'cyan' },
    { label: 'Occupied Units', value: '21', change: '87.5% occupancy', icon: 'users', tone: 'green' },
    { label: 'Outstanding Rent', value: '₦2.85M', change: '12% below last month', icon: 'wallet', tone: 'gold' },
  ],
  income: [
    { month: 'Jan', collected: 1.4, outstanding: 0.9, expenses: 0.6 },
    { month: 'Feb', collected: 1.8, outstanding: 0.7, expenses: 0.8 },
    { month: 'Mar', collected: 2.1, outstanding: 0.6, expenses: 0.7 },
    { month: 'Apr', collected: 2.35, outstanding: 0.55, expenses: 0.9 },
    { month: 'May', collected: 2.65, outstanding: 0.42, expenses: 0.75 },
    { month: 'Jun', collected: 2.9, outstanding: 0.38, expenses: 0.82 },
  ],
  rentStatus: [
    { name: 'Paid', value: 94, color: '#20d69a' },
    { name: 'Pending', value: 4, color: '#f4bf50' },
    { name: 'Overdue', value: 2, color: '#ff5f75' },
  ],
  alerts: [
    { type: 'danger', title: 'Rent overdue', detail: 'Mr. Adeyemi · Apt 2B', time: '₦240,000 · 2 days ago' },
    { type: 'warning', title: 'Lease expiring', detail: 'Lola Martins · Unit 4A', time: 'Expires in 18 days' },
    { type: 'success', title: 'Payment confirmed', detail: 'Mr. Johnson · Apt 1A', time: '₦180,000 · 1 hour ago' },
  ],
  properties: [
    {
      id: 1,
      name: 'Sunrise Apartments',
      location: 'Victoria Island, Lagos',
      units: 8,
      occupied: 7,
      status: 'Active',
      image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 2,
      name: 'Palmview Residence',
      location: 'Lekki Phase 1, Lagos',
      units: 6,
      occupied: 5,
      status: 'Active',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 3,
      name: 'Cedar Heights',
      location: 'Ikeja GRA, Lagos',
      units: 10,
      occupied: 9,
      status: 'Active',
      image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=85',
    },
  ],
  events: [
    { date: '31', month: 'DEC', title: 'Rent due', detail: 'Sunrise Apartments · 4 units', tone: 'purple' },
    { date: '05', month: 'JAN', title: 'Lease expiration', detail: 'Palmview · Unit 3B', tone: 'gold' },
    { date: '10', month: 'JAN', title: 'Property inspection', detail: 'Cedar Heights · Block A', tone: 'cyan' },
  ],
}

export const searchItems = [
  { label: 'Sunrise Apartments', meta: 'Property · Victoria Island' },
  { label: 'Mr. Adeyemi', meta: 'Tenant · Apt 2B' },
  { label: 'Palmview Residence', meta: 'Property · Lekki Phase 1' },
  { label: 'Lease #RT-2084', meta: 'Lease · Cedar Heights' },
]
