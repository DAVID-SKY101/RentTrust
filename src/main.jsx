import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

document.documentElement.dataset.renttrustStarted = 'true'

class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <main className="startup-page">
          <section className="startup-card" role="alert">
            <span className="section-kicker">RentTrust startup error</span>
            <h1>The app could not load</h1>
            <p>{this.state.error.message || 'An unexpected error stopped the app from starting.'}</p>
            <p className="startup-note">Open the browser console for details. If this followed a deployment, rebuild and redeploy the complete dist folder.</p>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </StrictMode>,
)
