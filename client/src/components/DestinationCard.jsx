import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from './ui'
import { cap } from '../lib/format'

/* ── Lightbox popup ── */
function Lightbox({ images, startIndex, name, onClose }) {
  const [idx, setIdx] = useState(startIndex)
  const list = images.filter(Boolean)

  const prev = () => setIdx((i) => (i - 1 + list.length) % list.length)
  const next = () => setIdx((i) => (i + 1) % list.length)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative mx-4 max-w-3xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white text-3xl font-bold hover:text-emerald-400 transition"
        >
          ✕
        </button>

        {/* Main image */}
        <div className="relative overflow-hidden rounded-2xl shadow-2xl">
          <img
            src={list[idx]}
            alt={`${name} photo ${idx + 1}`}
            className="w-full max-h-[70vh] object-cover"
          />

          {/* Gradient overlay bottom */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <p className="text-white font-semibold text-lg">{name}</p>
            <p className="text-white/70 text-sm">{idx + 1} / {list.length}</p>
          </div>

          {/* Prev/Next buttons */}
          {list.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600 text-white rounded-full w-10 h-10 flex items-center justify-center text-xl transition"
              >
                ‹
              </button>
              <button
                onClick={next}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-emerald-600 text-white rounded-full w-10 h-10 flex items-center justify-center text-xl transition"
              >
                ›
              </button>
            </>
          )}
        </div>

        {/* Thumbnail strip */}
        {list.length > 1 && (
          <div className="flex gap-2 mt-3 justify-center">
            {list.map((src, i) => (
              <button key={i} onClick={() => setIdx(i)}>
                <img
                  src={src}
                  alt=""
                  className={`h-14 w-20 object-cover rounded-lg border-2 transition ${
                    i === idx ? 'border-emerald-400 scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Main Card ── */
export default function DestinationCard({ destination: d, action }) {
  const [lightbox, setLightbox] = useState(null) // null | index

  const galleryImages = [
    d.image_url,
    ...(d.gallery_urls ? d.gallery_urls.split(',').map((s) => s.trim()) : []),
  ].filter(Boolean)

  const categoryEmoji = {
    beach: '🏖️',
    hill: '⛰️',
    heritage: '🏛️',
    nature: '🌿',
  }

  return (
    <>
      {/* Lightbox */}
      {lightbox !== null && (
        <Lightbox
          images={galleryImages}
          startIndex={lightbox}
          name={d.name}
          onClose={() => setLightbox(null)}
        />
      )}

      {/* Card */}
      <article className="group card flex flex-col overflow-hidden p-0 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 bg-white border border-slate-100">

        {/* Image with hover overlay */}
        <div className="relative overflow-hidden h-52 cursor-pointer" onClick={() => setLightbox(0)}>
          <img
            src={d.image_url}
            alt={d.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={(e) => { e.currentTarget.src = 'https://picsum.photos/seed/bd/900/600' }}
          />

          {/* Dark overlay on hover */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-white/90 text-slate-800 text-sm font-semibold px-4 py-2 rounded-full shadow">
              📷 View Photos ({galleryImages.length})
            </span>
          </div>

          {/* Category badge top-left */}
          <div className="absolute top-3 left-3">
            <span className="bg-white/90 backdrop-blur-sm text-slate-700 text-xs font-bold px-2 py-1 rounded-full shadow">
              {categoryEmoji[d.category] || '📍'} {cap(d.category)}
            </span>
          </div>

          {/* Budget badge top-right */}
          <div className="absolute top-3 right-3">
            <span className={`text-xs font-bold px-2 py-1 rounded-full shadow backdrop-blur-sm ${
              d.budget_level === 'low'
                ? 'bg-green-500/90 text-white'
                : d.budget_level === 'medium'
                ? 'bg-yellow-400/90 text-slate-800'
                : 'bg-red-400/90 text-white'
            }`}>
              {d.budget_level === 'low' ? '💚 Budget' : d.budget_level === 'medium' ? '💛 Mid-range' : '💎 Premium'}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-4 gap-2">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span>📍</span>
            <span>{d.division}</span>
          </div>

          <h3 className="text-lg font-bold text-slate-900 leading-tight">
            <Link to={`/destinations/${d.id}`} className="hover:text-emerald-700 transition-colors">
              {d.name}
            </Link>
          </h3>

          {d.summary && (
            <p className="flex-1 text-sm text-slate-500 leading-relaxed line-clamp-2">
              {d.summary}
            </p>
          )}

          {/* Bottom row */}
          <div className="flex items-center justify-between mt-2 pt-3 border-t border-slate-100">
            <Link
              to={`/destinations/${d.id}`}
              className="text-sm font-semibold text-emerald-600 hover:text-emerald-800 flex items-center gap-1 transition-colors"
            >
              Explore →
            </Link>

            {galleryImages.length > 1 && (
              <button
                onClick={() => setLightbox(0)}
                className="text-xs text-slate-400 hover:text-emerald-600 transition-colors flex items-center gap-1"
              >
                🖼️ {galleryImages.length} photos
              </button>
            )}

            {action && <div>{action}</div>}
          </div>
        </div>
      </article>
    </>
  )
}
