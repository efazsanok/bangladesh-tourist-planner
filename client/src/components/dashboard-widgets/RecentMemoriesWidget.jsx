import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api'
import SecureImage from '../SecureImage'
import { fmtDate } from '../../lib/format'

export const order = 40

// The three latest memories, shown on the dashboard the moment the user logs in.
export default function RecentMemoriesWidget() {
  const [memories, setMemories] = useState([])
  useEffect(() => {
    api.get('/memories').then((r) => setMemories(r.data.memories.slice(0, 3))).catch(() => {})
  }, [])

  if (!memories.length) return null
  return (
    <section className='card'>
      <div className='mb-3 flex items-center justify-between'>
        <h2 className='text-lg font-semibold'>📸 Recent memories</h2>
        <Link to='/memories' className='text-sm font-medium text-emerald-700 underline'>View all</Link>
      </div>
      <div className='grid gap-3 sm:grid-cols-3'>
        {memories.map((m) => (
          <Link key={m.id} to='/memories' className='overflow-hidden rounded-lg border border-slate-200 hover:border-emerald-400'>
            {m.photos[0]
              ? <SecureImage photoId={m.photos[0]} alt={m.title} className='h-28 w-full object-cover' />
              : <div className='flex h-28 items-center justify-center bg-slate-100 text-2xl'>📝</div>}
            <div className='p-3'>
              <p className='font-medium'>{m.title}</p>
              <p className='text-xs text-slate-500'>{m.trip_title} · {fmtDate(m.memory_date)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}