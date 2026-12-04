import { useEffect, useState } from 'react'
import api from '../api'

export default function SecureImage({ photoId, alt = '', className = '', onClick }) {
  const [src, setSrc] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let url = ''
    let cancelled = false
    api.get(`/memories/photos/${photoId}`, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        url = URL.createObjectURL(res.data)
        setSrc(url)
      })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [photoId])

  if (failed) {
    return <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-400 ${className}`}>Photo unavailable</div>
  }
  if (!src) return <div className={`animate-pulse bg-slate-200 ${className}`} style={{ minHeight: 120, minWidth: 120 }} />
  return <img src={src} alt={alt} loading='lazy' onClick={onClick} className={className} />
}