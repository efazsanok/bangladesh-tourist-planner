import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import MemoryCard from '../components/MemoryCard'
import MemoryForm from '../components/MemoryForm'
import { ErrorBox, PageHeader, Spinner } from '../components/ui'

export const route = { path: '/memories', access: 'auth' }

export default function Memories() {
  const [memories, setMemories] = useState(null)
  const [trips, setTrips] = useState([])
  const [filter, setFilter] = useState('all')
  const [newTripId, setNewTripId] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get('/memories').then((r) => setMemories(r.data.memories)).catch((e) => setError(errMsg(e)))
    // Only ongoing and past trips can receive memories.
    api.get('/trips').then((r) => setTrips(r.data.trips.filter((t) => t.status !== 'upcoming'))).catch(() => {})
  }, [])
  useEffect(() => { load() }, [load])

  if (!memories) return error ? <ErrorBox>{error}</ErrorBox> : <Spinner />

  const tripOptions = [...new Map(memories.map((m) => [m.trip_id, m.trip_title]))]
  const byTrip = new Map()
  memories
    .filter((m) => filter === 'all' || String(m.trip_id) === filter)
    .forEach((m) => {
      if (!byTrip.has(m.trip_id)) byTrip.set(m.trip_id, { id: m.trip_id, title: m.trip_title, items: [] })
      byTrip.get(m.trip_id).items.push(m)
    })
  const groups = [...byTrip.values()]
  const chosenTrip = trips.find((t) => String(t.id) === newTripId)

  return (
    <div>
      <PageHeader title='My memories' subtitle='Photos and notes from the trips you have taken.'>
        <Link to='/my-trips' className='btn-secondary'>← My trips</Link>
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>

      <div className='card mb-6'>
        {adding && chosenTrip ? (
          <MemoryForm trip={chosenTrip} onCancel={() => setAdding(false)}
            onSaved={() => { setAdding(false); setNewTripId(''); load() }} />
        ) : (
          <div className='flex flex-wrap items-end gap-3'>
            <div className='min-w-56 flex-1'>
              <label className='label' htmlFor='mem-trip'>Add a memory to a trip</label>
              <select id='mem-trip' className='input' value={newTripId} onChange={(e) => setNewTripId(e.target.value)}>
                <option value=''>Choose an ongoing or past trip...</option>
                {trips.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.status})</option>)}
              </select>
            </div>
            <button className='btn-primary' disabled={!chosenTrip} onClick={() => setAdding(true)}>+ Add memory</button>
          </div>
        )}
      </div>

      {tripOptions.length > 1 && (
        <div className='mb-5 flex flex-wrap gap-2'>
          {[['all', 'All trips'], ...tripOptions.map(([id, title]) => [String(id), title])].map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${filter === key ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <div className='card text-center text-slate-600'>
          No memories yet. Pick a trip above, or open one from <Link className='font-medium text-emerald-700 underline' to='/my-trips'>My trips</Link>.
        </div>
      ) : groups.map((g) => (
        <section key={g.id} className='mb-8 space-y-4'>
          <h2 className='text-xl font-semibold'><Link to={`/trips/${g.id}`} className='hover:text-emerald-700'>{g.title}</Link></h2>
          {g.items.map((m) => <MemoryCard key={m.id} memory={m} onChanged={load} />)}
        </section>
      ))}
    </div>
  )
}