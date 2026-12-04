import { useEffect, useMemo, useState } from 'react'
import api, { errMsg } from '../api'
import { ErrorBox } from './ui'
import { todayStr } from '../lib/format'

const MAX_FILES = 6
const MAX_MB = 5
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Create a memory (trip is required) or edit one (memory is given; photos are managed on the card).
export default function MemoryForm({ trip, memory, onSaved, onCancel }) {
  const editing = !!memory
  const latest = trip.end_date < todayStr() ? trip.end_date : todayStr()
  const [form, setForm] = useState({
    title: memory?.title || '',
    note: memory?.note || '',
    memory_date: memory?.memory_date || latest,
  })
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const pick = (e) => {
    const chosen = Array.from(e.target.files)
    setError('')
    if (chosen.length > MAX_FILES) return setError(`Choose at most ${MAX_FILES} photos at a time`)
    const bad = chosen.find((f) => !TYPES.includes(f.type) || f.size > MAX_MB * 1024 * 1024)
    if (bad) return setError(`${bad.name} must be a JPG, PNG or WEBP image up to ${MAX_MB} MB`)
    setFiles(chosen)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (editing) {
        await api.put(`/memories/${memory.id}`, form)
      } else {
        const data = new FormData()
        Object.entries(form).forEach(([key, value]) => data.append(key, value))
        files.forEach((f) => data.append('photos', f))
        await api.post(`/trips/${trip.id}/memories`, data)
      }
      onSaved()
    } catch (err) {
      setError(errMsg(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <h3 className='text-lg font-semibold'>{editing ? 'Edit memory' : `New memory${trip.title ? ` - ${trip.title}` : ''}`}</h3>
      <ErrorBox>{error}</ErrorBox>
      <div className='grid gap-4 sm:grid-cols-3'>
        <div className='sm:col-span-2'>
          <label className='label' htmlFor='mem-title'>Title</label>
          <input id='mem-title' className='input' required minLength={3} maxLength={120} value={form.title}
            onChange={set('title')} placeholder='Sunset at the beach' />
        </div>
        <div>
          <label className='label' htmlFor='mem-date'>Date</label>
          <input id='mem-date' type='date' className='input' min={trip.start_date} max={latest}
            value={form.memory_date} onChange={set('memory_date')} />
        </div>
      </div>
      <div>
        <label className='label' htmlFor='mem-note'>Memory note</label>
        <textarea id='mem-note' className='input' rows={4} maxLength={2000} value={form.note}
          onChange={set('note')} placeholder='What made this moment special?' />
      </div>
      {!editing && (
        <div>
          <label className='label' htmlFor='mem-photos'>Photos (up to {MAX_FILES}, {MAX_MB} MB each)</label>
          <input id='mem-photos' type='file' multiple accept='image/jpeg,image/png,image/webp' onChange={pick}
            className='block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-emerald-700' />
          {previews.length > 0 && (
            <div className='mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6'>
              {previews.map((src, i) => <img key={src} src={src} alt={`Selected photo ${i + 1}`} className='h-20 w-full rounded-lg object-cover' />)}
            </div>
          )}
        </div>
      )}
      <div className='flex gap-2'>
        <button className='btn-primary' disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Save memory'}</button>
        <button type='button' className='btn-secondary' onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  )
}