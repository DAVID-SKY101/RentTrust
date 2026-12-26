import logo from '../../assets/renttrust-logo.png'

export default function DashboardFooter() {
  return (
    <footer className="dashboard-footer">
      <div><img src={logo} alt="RentTrust" /><p>Premium property management for modern landlords.</p></div>
      <nav><button>Privacy</button><button>Support</button><button>Terms</button></nav>
      <span>© {new Date().getFullYear()} RentTrust. All rights reserved.</span>
    </footer>
  )
}
