import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api'
import AiPlanView from '../components/AiPlanView'
import { ErrorBox, Notice, PageHeader, Spinner } from '../components/ui'
import { addDaysStr, cap, fmtDate, fmtMoney, todayStr } from '../lib/format'

export const route = { path: '/ai-planner', access: 'auth', nav: 'AI Planner', navOrder: 45 }

const INTERESTS = ['beach', 'hill', 'heritage', 'nature']

export default function AiPlanner() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    travelers: 2, budget: 20000, days: '',
    window_start: addDaysStr(todayStr(), 7), window_end: addDaysStr(todayStr(), 21), interests: [],
  })
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(null) // the values that were really sent (used when finalizing)
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [finalizing, setFinalizing] = useState(false)
  const [error, setError] = useState('')

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const toggle = (i) => setForm({
    ...form,
    interests: form.interests.includes(i) ? form.interests.filter((x) => x !== i) : [...form.interests, i],
  })

  const generate = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    setResult(null)
    const payload = {
      travelers: Number(form.travelers), budget: Number(form.budget),
      window_start: form.window_start, window_end: form.window_end,
      days: form.days ? Number(form.days) : undefined, interests: form.interests,
    }
    try {
      // The AI step can take a while, so this request may wait up to 60 seconds.
      const { data } = await api.post('/ai-planner/generate', payload, { timeout: 60000 })
      setResult(data)
      setRequest(payload)
      setSelected(data.plans[0]?.id || null)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const finalize = async (plan) => {
    setError('')
    setFinalizing(true)
    try {
      const { data } = await api.post('/ai-planner/finalize', {
        destination_id: plan.destination.id, title: plan.title,
        start_date: plan.start_date, end_date: plan.end_date,
        travelers: request.travelers, total_budget: request.budget,
        items: plan.itinerary.flatMap((day) => day.items.map((i) => ({
          attraction_id: i.attraction_id, day_number: day.day, start_time: i.start_time, notes: i.note,
        }))),
      })
      navigate(`/trips/${data.trip.id}`)
    } catch (err) {
      setError(errMsg(err))
      setFinalizing(false)
    }
  }

  const plan = result?.plans.find((p) => p.id === selected)

  return (
    <div>
      <PageHeader title="AI Trip Planner"
        subtitle="Tell us your group size, budget and dates. AI picks the places and dates and plans the trip." />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={generate} className="card h-fit space-y-4">
          <ErrorBox>{error}</ErrorBox>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="travelers">Members</label>
              <input id="travelers" name="travelers" type="number" min="1" max="50" className="input"
                value={form.travelers} onChange={change} />
            </div>
            <div>
              <label className="label" htmlFor="days">Trip length</label>
              <select id="days" name="days" className="input" value={form.days} onChange={change}>
                <option value="">AI decides</option>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} day{n > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="budget">Total budget (BDT)</label>
            <input id="budget" name="budget" type="number" min="1000" className="input"
              value={form.budget} onChange={change} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="window_start">Travel from</label>
              <input id="window_start" name="window_start" type="date" min={todayStr()} className="input"
                value={form.window_start} onChange={change} />
            </div>
            <div>
              <label className="label" htmlFor="window_end">Travel until</label>
              <input id="window_end" name="window_end" type="date" min={form.window_start} className="input"
                value={form.window_end} onChange={change} />
            </div>
          </div>
          <fieldset>
            <legend className="label">Interests (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((i) => (
                <button type="button" key={i} aria-pressed={form.interests.includes(i)} onClick={() => toggle(i)}
                  className={`rounded-full px-3 py-1 text-sm ${form.interests.includes(i)
                    ? 'bg-emerald-600 text-white' : 'bg-white ring-1 ring-slate-300 hover:bg-slate-100'}`}>
                  {cap(i)}
                </button>
              ))}
            </div>
          </fieldset>
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Planning...' : 'Plan my trip with AI'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-2">
          {busy && (
            <div className="card"><Spinner label="Checking weather, prices and dates, then planning..." /></div>
          )}
          {!busy && !result && (
            <div className="card text-center text-slate-500">Your trip plans will appear here.</div>
          )}
          {result && result.plans.length === 0 && (
            <Notice tone="warn">
              No destination fits this budget with safe weather in your dates
              ({result.excluded.overBudget} over budget, {result.excluded.badWeather} with dangerous weather).
              Try a bigger budget, fewer members, a shorter trip or a wider date range.
            </Notice>
          )}
          {result && result.engine === 'rules' && result.plans.length > 0 && (
            <Notice tone="info">
              The AI service is not available right now, so these plans were made by the built-in rule engine.
              They are still checked against your budget and the weather.
            </Notice>
          )}
          {result && result.plans.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Plan options">
              {result.plans.map((p, idx) => (
                <button key={p.id} role="tab" aria-selected={p.id === selected} onClick={() => setSelected(p.id)}
                  className={`rounded-xl border p-3 text-left text-sm ${p.id === selected
                    ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                  <p className="font-semibold">Option {idx + 1}: {p.destination.name}</p>
                  <p className="text-slate-600">{fmtDate(p.start_date)} · {p.days} days</p>
                  <p className="text-slate-600">{fmtMoney(p.cost.total)} · match {p.matchScore}/100</p>
                </button>
              ))}
            </div>
          )}
          {plan && <AiPlanView plan={plan} busy={finalizing} onFinalize={finalize} />}
        </div>
      </div>
    </div>
  )
}
