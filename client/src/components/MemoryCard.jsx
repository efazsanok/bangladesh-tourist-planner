import { useEffect, useRef, useState } from 'react'
import api, { errMsg } from '../api'
import MemoryForm from './MemoryForm'
import SecureImage from './SecureImage'
import { ErrorBox } from './ui'
import { fmtDate } from '../lib/format'

export default function MemoryCard({ memory, onChanged, showTrip = false }) {
  const [editing, setEditing] = useState(false)
  const [viewer, setViewer] = useState(null) 
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef(null)
  const photos = memory.photos
  const trip = { id: memory.trip_id, start_date: memory.trip_start, end_date: memory.trip_end }

  useEffect(() => {
    if (viewer === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') setViewer(null)
      if (e.key === 'ArrowRight') setViewer((i) => (i + 1) % photos.length)
      if (e.key === 'ArrowLeft') setViewer((i) => (i - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewer, photos.length])

  const run = async (action) => {
    setError('')
    setBusy(true)
    try { await action(); onChanged() } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = () => window.confirm(`Delete the memory ${memory.title} and all its photos?`) && run(() => api.delete(`/memories/${memory.id}`))
  const removePhoto = (id) => window.confirm('Remove this photo?') && run(async () => { await api.delete(`/memories/photos/${id}`); setViewer(null) })
  const addPhotos = (e) => {
    const data = new FormData()
    Array.from(e.target.files).forEach((f) => data.append('photos', f))
    const any = e.target.files.length > 0
    e.target.value = ''
    if (any) run(() => api.post(`/memories/${memory.id}/photos`, data))
  }

  if (editing) {
    return (
      <div className='card'>
        <MemoryForm trip={trip} memory={memory} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged() }} />
      </div>
    )
  }

  return (
    <article className='card'>
      <div className='flex flex-wrap items-start justify-between gap-2'>
        <div>
          <h3 className='text-lg font-semibold'>{memory.title}</h3>
          <p className='text-sm text-slate-500'>{fmtDate(memory.memory_date)}{showTrip && ` · ${memory.trip_title}`}</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <button className='btn-secondary' onClick={() => fileInput.current.click()} disabled={busy}>+ Photos</button>
          <button className='btn-secondary' onClick={() => setEditing(true)} disabled={busy}>Edit</button>
          <button className='btn-danger' onClick={remove} disabled={busy}>Delete</button>
          <input ref={fileInput} type='file' accept='image/jpeg,image/png,image/webp' multiple hidden onChange={addPhotos} />
        </div>
      </div>
      {memory.note && <p className='mt-3 whitespace-pre-line text-slate-700'>{memory.note}</p>}
      {photos.length > 0 && (
        <div className='mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4'>
          {photos.map((id, i) => (
            <button key={id} type='button' onClick={() => setViewer(i)} className='overflow-hidden rounded-lg' aria-label={`Open photo ${i + 1}`}>
              <SecureImage photoId={id} alt={`${memory.title} photo ${i + 1}`} className='h-32 w-full object-cover transition hover:scale-105' />
            </button>
          ))}
        </div>
      )}
      <div className='mt-3'><ErrorBox>{error}</ErrorBox></div>

      {viewer !== null && photos[viewer] && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4' role='dialog' aria-modal='true' onClick={() => setViewer(null)}>
          <div className='flex max-h-full max-w-4xl flex-col items-center gap-3' onClick={(e) => e.stopPropagation()}>
            <SecureImage photoId={photos[viewer]} alt={memory.title} className='max-h-[75vh] w-auto rounded-lg object-contain' />
            <div className='flex flex-wrap justify-center gap-2'>
              <button className='btn-secondary' onClick={() => setViewer((viewer - 1 + photos.length) % photos.length)}>← Prev</button>
              <span className='self-center text-sm text-white'>{viewer + 1} / {photos.length}</span>
              <button className='btn-secondary' onClick={() => setViewer((viewer + 1) % photos.length)}>Next →</button>
              <button className='btn-danger' onClick={() => removePhoto(photos[viewer])}>Delete photo</button>
              <button className='btn-secondary' onClick={() => setViewer(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}