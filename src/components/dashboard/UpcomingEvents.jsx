import { CalendarDays } from 'lucide-react'

export default function UpcomingEvents({ events }) {
  return (
    <section className="panel events-panel" id="events">
      <div className="panel-heading"><div><span className="section-kicker">Calendar</span><h2>Upcoming Events</h2></div><button className="text-button">Full calendar</button></div>
      {!events.length && <div className="state-panel">No upcoming events.</div>}
      <div className="event-list">
        {events.map((event) => (
          <article className="event-item" key={`${event.date}-${event.title}`}>
            <div className={`event-date tone-${event.tone}`}><strong>{event.date}</strong><span>{event.month}</span></div>
            <div><strong>{event.title}</strong><span>{event.detail}</span></div>
            <CalendarDays size={17} />
          </article>
        ))}
      </div>
    </section>
  )
}
