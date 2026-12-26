import { ArrowRight, Plus, Sparkles } from 'lucide-react'
const heroImage = 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1600&q=88'

export default function DashboardHero({ onAction, name }) {
  return (
    <section className="dashboard-hero" id="dashboard">
      <img src={heroImage} alt="Modern RentTrust property" />
      <div className="hero-overlay" />
      <div className="hero-content">
        <span className="eyebrow"><Sparkles size={14} /> Portfolio overview</span>
        <h1>Welcome back, {name}</h1>
        <p>Here is what is happening across your properties today.</p>
        <div className="hero-actions">
          <button className="primary-button" onClick={() => onAction('Add Property')}><Plus size={17} /> Add property</button>
          <button className="secondary-button" onClick={() => onAction('View reports')}>View reports <ArrowRight size={17} /></button>
        </div>
      </div>
    </section>
  )
}
