import { Link } from 'react-router-dom'

export const order = 5

// Shortcut card on the dashboard that opens the AI Trip Planner
export default function AiPlannerWidget() {
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3" aria-label="AI trip planner">
      <div>
        <h2 className="text-lg font-semibold">Let AI plan your next trip</h2>
        <p className="text-sm text-slate-600">
          Give your group size, budget and dates - AI picks the places and builds the itinerary.
        </p>
      </div>
      <Link to="/ai-planner" className="btn-primary">Try the AI Planner</Link>
    </section>
  )
}
