import { Badge, Notice, ratingTone } from './ui'
import { cap, fmtDate, fmtMoney } from '../lib/format'

const SOURCE = {
  forecast: 'live forecast', climate: 'average climate data', mixed: 'live forecast + average climate data',
}

// Shows one planned trip: summary, weather, day-by-day itinerary, cost breakdown and the Finalize button.
export default function AiPlanView({ plan, busy, onFinalize }) {
  const d = plan.destination
  return (
    <article className="card space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row">
        <img src={d.image_url} alt={d.name} loading="lazy"
          className="h-40 w-full rounded-lg bg-slate-200 object-cover sm:w-56"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold">{plan.title}</h2>
            <Badge tone="green">{cap(d.category)}</Badge>
            {plan.aiWritten ? <Badge tone="blue">AI-written</Badge> : <Badge>Rule-based</Badge>}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {d.name}, {d.division} · {fmtDate(plan.start_date)} to {fmtDate(plan.end_date)} ({plan.days} days)
          </p>
          <p className="mt-2 text-slate-700">{plan.summary}</p>
          <p className="mt-2 text-sm text-slate-500">
            Match {plan.matchScore}/100 · weather {plan.weather.score}/100 (from {SOURCE[plan.weather.source]})
          </p>
        </div>
      </div>

      <section>
        <h3 className="mb-2 font-semibold">Why this plan</h3>
        <ul className="list-disc space-y-0.5 pl-5 text-sm text-slate-600">
          {plan.why.map((w) => <li key={w}>{w}</li>)}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Day by day</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {plan.itinerary.map((day) => (
            <div key={day.day} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">Day {day.day} · {fmtDate(day.date)}</p>
                <Badge tone={ratingTone(day.rating)}>{day.rating}</Badge>
              </div>
              <p className="text-sm text-slate-500">{day.theme}</p>
              {day.items.length === 0 && <p className="mt-2 text-sm text-slate-500">Free time to relax.</p>}
              <ul className="mt-2 space-y-2">
                {day.items.map((i) => (
                  <li key={i.attraction_id} className="text-sm">
                    <span className="font-medium">{i.start_time.slice(0, 5)}</span> {i.title}{' '}
                    <Badge tone={i.activity_type === 'outdoor' ? 'green' : 'slate'}>{i.activity_type}</Badge>
                    {i.est_cost > 0 && <span className="text-slate-500"> · {fmtMoney(i.est_cost)}</span>}
                    {i.note && <p className="text-slate-500">{i.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Estimated cost</h3>
        <table className="w-full text-sm">
          <tbody>
            {plan.cost.items.map((c) => (
              <tr key={c.category} className="border-b border-slate-100">
                <td className="py-1.5">{c.label} <span className="text-slate-500">({c.detail})</span></td>
                <td className="py-1.5 text-right">{fmtMoney(c.amount)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-2">Total · {fmtMoney(plan.cost.perPerson)} per person</td>
              <td className="py-2 text-right">{fmtMoney(plan.cost.total)} ({plan.budgetUsedPct}% of budget)</td>
            </tr>
          </tbody>
        </table>
      </section>

      {plan.tips.length > 0 && (
        <Notice tone="info"><strong>Tips:</strong> {plan.tips.join(' ')}</Notice>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        <button className="btn-primary" disabled={busy} onClick={() => onFinalize(plan)}>
          {busy ? 'Creating trip...' : 'Finalize this plan'}
        </button>
        <p className="text-sm text-slate-500">
          Nothing is saved until you press Finalize. You can edit the trip afterwards.
        </p>
      </div>
    </article>
  )
}
