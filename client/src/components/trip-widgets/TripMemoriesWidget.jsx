import { useCallback, useEffect, useState } from 'react'
import api, { errMsg } from '../../api'
import MemoryCard from '../MemoryCard'
import MemoryForm from '../MemoryForm'
import { ErrorBox, Notice, Spinner } from '../ui'

export const order = 90

// Shows the memories of this trip on the trip page and lets the owner add more.
export default function TripMemoriesWidget({ trip }) {
  const [data, setData] = useState(null)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get(`/trips/${trip.id}/memories`).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)))
  }, [trip.id])
  useEffect(() => { load() }, [load])

  if (!data) return error ? <ErrorBox>{error}</ErrorBox> : <Spinner label='Loading memories...' />

  return (
    <section className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-xl font-semibold'>📸 Trip memories</h2>
        {data.can_add && !adding && <button className='btn-primary' onClick={() => setAdding(true)}>+ Add memory</button>}
      </div>
      {!data.can_add && <Notice>Memories unlock when your trip starts. Come back to add photos and notes.</Notice>}
      {adding && (
        <div className='card'>
          <MemoryForm trip={data.trip} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} />
        </div>
      )}
      {data.memories.map((m) => <MemoryCard key={m.id} memory={m} onChanged={load} />)}
      {data.can_add && !adding && data.memories.length === 0 && (
        <p className='text-sm text-slate-500'>No memories yet. Add your first photo and note.</p>
      )}
    </section>
  )
}