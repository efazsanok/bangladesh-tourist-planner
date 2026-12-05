import { useState, useEffect, useRef } from 'react'
import { BD_MAP_DISTRICTS } from '../data/bdMapPaths'

export const route = { path: '/photomap', access: 'public', nav: 'Photo Map', navOrder: 55 }

/* ── Division Color Palette (Matching Image 1) ─────────────────── */
const DIVISIONS = [
  { name: 'Dhaka', base: '#d1fae5', active: '#059669', stroke: '#a7f3d0' },
  { name: 'Chittagong', base: '#dbeafe', active: '#2563eb', stroke: '#bfdbfe' },
  { name: 'Sylhet', base: '#cffafe', active: '#0891b2', stroke: '#a5f3fc' },
  { name: 'Barisal', base: '#fce7f3', active: '#db2777', stroke: '#fbcfe8' },
  { name: 'Khulna', base: '#ede9fe', active: '#7c3aed', stroke: '#ddd6fe' },
  { name: 'Rajshahi', base: '#fef3c7', active: '#d97706', stroke: '#fde68a' },
  { name: 'Rangpur', base: '#ecfccb', active: '#65a30d', stroke: '#d9f99d' },
  { name: 'Mymensingh', base: '#ffedd5', active: '#ea580c', stroke: '#fed7aa' },
]

const divMeta = (divName) =>
  DIVISIONS.find((d) => d.name === divName) || {
    base: '#f1f5f9',
    active: '#059669',
    stroke: '#cbd5e1',
  }

export default function PhotoMap() {
  const [visited, setVisited] = useState({}) // { [id]: true | photoUrl }
  const [userName, setUserName] = useState('')
  const [homeDistrict, setHomeDistrict] = useState('')
  const [posterTitle, setPosterTitle] = useState('My Bangladesh')
  const [search, setSearch] = useState('')
  const [activeDivTab, setActiveDivTab] = useState('all')
  const [hovered, setHovered] = useState(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [selectedForPhoto, setSelectedForPhoto] = useState(null)
  const [downloading, setDownloading] = useState(false)

  const svgRef = useRef(null)
  const photoInputRef = useRef(null)

  // Load from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('bd_tourist_map_v5')
      if (saved) {
        const d = JSON.parse(saved)
        if (d.visited) setVisited(d.visited)
        if (d.userName) setUserName(d.userName)
        if (d.homeDistrict) setHomeDistrict(d.homeDistrict)
        if (d.posterTitle) setPosterTitle(d.posterTitle)
      }
    } catch (e) {
      console.error(e)
    }
  }, [])

  // Save to local storage
  useEffect(() => {
    try {
      localStorage.setItem(
        'bd_tourist_map_v5',
        JSON.stringify({ visited, userName, homeDistrict, posterTitle })
      )
    } catch (e) {
      console.error(e)
    }
  }, [visited, userName, homeDistrict, posterTitle])

  // Toggle district visited
  const toggleDistrict = (id) => {
    setVisited((prev) => {
      const next = { ...prev }
      if (next[id]) {
        delete next[id]
      } else {
        next[id] = true
      }
      return next
    })
  }

  // Toggle entire division
  const toggleDivision = (divName) => {
    const divDistricts = BD_MAP_DISTRICTS.filter((d) => d.division === divName)
    const allVisited = divDistricts.every((d) => !!visited[d.id])

    setVisited((prev) => {
      const next = { ...prev }
      divDistricts.forEach((d) => {
        if (allVisited) {
          delete next[d.id]
        } else {
          next[d.id] = true
        }
      })
      return next
    })
  }

  // Select all / clear all
  const selectAll = () => {
    const all = {}
    BD_MAP_DISTRICTS.forEach((d) => {
      all[d.id] = true
    })
    setVisited(all)
  }

  const clearAll = () => {
    if (window.confirm('Clear all visited districts?')) {
      setVisited({})
    }
  }

  // Photo upload
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file || !selectedForPhoto) return
    const reader = new FileReader()
    reader.onload = (event) => {
      setVisited((prev) => ({
        ...prev,
        [selectedForPhoto.id]: event.target?.result,
      }))
      setSelectedForPhoto(null)
    }
    reader.readAsDataURL(file)
  }

  // Statistics
  const visitedIds = Object.keys(visited)
  const visitedCount = visitedIds.length
  const visitedDistrictsList = BD_MAP_DISTRICTS.filter((d) => visited[d.id])
  const visitedDivisions = new Set(visitedDistrictsList.map((d) => d.division))
  const visitedDivisionsCount = visitedDivisions.size
  const percentage = Math.round((visitedCount / 64) * 100)

  // Filtered districts
  const filteredDistricts = BD_MAP_DISTRICTS.filter((d) => {
    const matchesSearch =
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.division.toLowerCase().includes(search.toLowerCase())
    const matchesDiv = activeDivTab === 'all' || d.division === activeDivTab
    return matchesSearch && matchesDiv
  })

  // Download high-res poster
  const downloadPoster = () => {
    if (!svgRef.current) return
    setDownloading(true)

    const svgElement = svgRef.current
    const svgString = new XMLSerializer().serializeToString(svgElement)
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const URLObject = window.URL || window.webkitURL || window
    const blobURL = URLObject.createObjectURL(svgBlob)

    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 1560
      const context = canvas.getContext('2d')
      if (context) {
        context.fillStyle = '#f8f5ee'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)

        const pngURL = canvas.toDataURL('image/png')
        const downloadLink = document.createElement('a')
        const cleanName = (userName || posterTitle).replace(/\s+/g, '_')
        downloadLink.download = `${cleanName}_Travel_Map.png`
        downloadLink.href = pngURL
        downloadLink.click()
      }
      URLObject.revokeObjectURL(blobURL)
      setDownloading(false)
    }
    image.onerror = () => {
      setDownloading(false)
      alert('Could not render image. Please try again.')
    }
    image.src = blobURL
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-4 px-3 sm:px-6">
      <div className="mx-auto max-w-[1440px]">
        {/* ── Top Header Bar ───────────────────────────────────────────── */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm border border-slate-200">
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <span>🗺️</span> Bangladesh Travel Map
            </h1>
            <p className="text-xs text-slate-500">
              Interactive map tracking your travels across all 64 districts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={selectAll}
              className="rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
            >
              Select All
            </button>
            <button
              onClick={clearAll}
              className="rounded-xl bg-slate-100 hover:bg-red-50 hover:text-red-600 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
            >
              Reset
            </button>
            <button
              onClick={downloadPoster}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              {downloading ? '⏳ Rendering...' : '⬇️ Download Poster'}
            </button>
          </div>
        </div>

        {/* ── Main 50-50 Split Layout (Left: Tight Controls, Right: Big Map) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* ════ LEFT COLUMN: Compact Controls & Tight District List (50%) ════ */}
          <div className="space-y-3">
            {/* Compact Profile Card */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Your Name (Poster Title)
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => {
                      setUserName(e.target.value)
                      if (e.target.value) setPosterTitle(`${e.target.value}'s Bangladesh`)
                    }}
                    placeholder="e.g. Rubaiyat Ratul"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Home District
                  </label>
                  <select
                    value={homeDistrict}
                    onChange={(e) => setHomeDistrict(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 outline-none"
                  >
                    <option value="">Select Home District</option>
                    {BD_MAP_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Compact Progress Stats Bar */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-2 text-xs">
                <div>
                  <span className="font-extrabold text-slate-800 text-sm">{percentage}%</span>
                  <span className="text-slate-500 ml-1.5 font-medium">of Bangladesh Explored</span>
                </div>
                <div className="font-bold text-emerald-700">
                  {visitedCount} / 64 Districts • {visitedDivisionsCount} / 8 Divisions
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>

            {/* Compact Districts Management Card */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200">
              {/* Header with Search and Active Division Filter */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-bold text-slate-800 whitespace-nowrap">
                  Districts ({filteredDistricts.length})
                </h3>
                <div className="relative flex-1 max-w-[240px]">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search district..."
                    className="w-full rounded-lg border border-slate-200 pl-2.5 pr-6 py-1 text-xs font-medium text-slate-700 placeholder-slate-400 focus:border-emerald-500 outline-none"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1 text-xs text-slate-400 hover:text-slate-600"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Division Pills (Compact) */}
              <div className="flex gap-1 overflow-x-auto pb-1.5 scrollbar-none mb-2">
                <button
                  onClick={() => setActiveDivTab('all')}
                  className={`flex-shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    activeDivTab === 'all'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {DIVISIONS.map((d) => {
                  const divDistricts = BD_MAP_DISTRICTS.filter((dist) => dist.division === d.name)
                  const countInDiv = divDistricts.filter((dist) => !!visited[dist.id]).length
                  return (
                    <button
                      key={d.name}
                      onClick={() => setActiveDivTab(d.name)}
                      className={`flex-shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold flex items-center gap-1 ${
                        activeDivTab === d.name
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{d.name}</span>
                      {countInDiv > 0 && (
                        <span className="rounded bg-black/10 px-1 text-[9px]">
                          {countInDiv}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Tight 2-Column Grid for Districts (Compact Space) */}
              <div className="max-h-[500px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {filteredDistricts.map((d) => {
                  const isVisited = !!visited[d.id]
                  const hasPhoto = typeof visited[d.id] === 'string'
                  const meta = divMeta(d.division)

                  return (
                    <div
                      key={d.id}
                      onClick={() => toggleDistrict(d.id)}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border cursor-pointer select-none transition ${
                        isVisited
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                          : 'bg-white border-slate-100 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`h-3.5 w-3.5 rounded flex-shrink-0 flex items-center justify-center text-[9px] font-bold ${
                            isVisited
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 bg-white'
                          }`}
                        >
                          {isVisited && '✓'}
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold leading-tight truncate">{d.name}</p>
                          <p className="text-[10px] text-slate-400 leading-tight">
                            {d.division}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedForPhoto(d)
                          photoInputRef.current?.click()
                        }}
                        className={`text-xs p-0.5 rounded transition ml-1 flex-shrink-0 ${
                          hasPhoto
                            ? 'text-emerald-700 bg-emerald-100'
                            : 'text-slate-300 hover:text-emerald-600'
                        }`}
                        title="Upload/change photo"
                      >
                        {hasPhoto ? '🖼️' : '📷'}
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* Division Quick Toggles */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-400">
                <span>💡 Click any district to toggle</span>
                {activeDivTab !== 'all' && (
                  <button
                    onClick={() => toggleDivision(activeDivTab)}
                    className="text-emerald-700 font-bold hover:underline"
                  >
                    Toggle all in {activeDivTab}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ════ RIGHT COLUMN: Large 50% Bangladesh Map Poster (Image 1 Style) ═ */}
          <div className="w-full flex justify-center">
            <div
              className="relative w-full rounded-3xl p-6 sm:p-8 shadow-xl border transition-all"
              style={{
                backgroundColor: '#f8f5ee',
                borderColor: '#e5ded0',
              }}
            >
              {/* SVG Vector Map (Large and filling half page) */}
              <svg
                ref={svgRef}
                viewBox="0 0 600 780"
                className="w-full h-auto select-none"
                style={{ filter: 'drop-shadow(0 6px 18px rgba(0,0,0,0.03))' }}
              >
                {/* SVG Defs for pattern clipping */}
                <defs>
                  {BD_MAP_DISTRICTS.map((d) => (
                    <clipPath key={`clip-${d.id}`} id={`clip-${d.id}`}>
                      <path d={d.d} />
                    </clipPath>
                  ))}
                </defs>

                {/* ── Top Header Section (Exact Image 1 Style) ── */}
                <g transform="translate(40, 50)">
                  <text
                    x="0"
                    y="0"
                    fill="#6b7280"
                    fontSize="12"
                    fontWeight="700"
                    letterSpacing="1.5"
                  >
                    BANGLADESH TRAVEL MAP
                  </text>
                  <text
                    x="0"
                    y="34"
                    fill="#1f2937"
                    fontSize="32"
                    fontWeight="900"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  >
                    {userName ? `${userName}'s Bangladesh` : posterTitle}
                  </text>
                  {homeDistrict && (
                    <text x="0" y="52" fill="#6b7280" fontSize="11" fontWeight="600">
                      📍 Home District: {homeDistrict}
                    </text>
                  )}
                </g>

                {/* ── Top Right Counter Badge (Exact Image 1 Style: 14 / 64) ── */}
                <g transform="translate(560, 50)">
                  <text
                    x="0"
                    y="30"
                    textAnchor="end"
                    fill="#047857"
                    fontSize="42"
                    fontWeight="900"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  >
                    {visitedCount}
                    <tspan fill="#9ca3af" fontSize="22" fontWeight="600">
                      {' '}/ 64
                    </tspan>
                  </text>
                </g>

                {/* ── Geographic District Paths with Pastel & Rich Active Colors ── */}
                <g transform="translate(0, 35)">
                  {BD_MAP_DISTRICTS.map((d) => {
                    const isVisited = !!visited[d.id]
                    const photoUrl = typeof visited[d.id] === 'string' ? visited[d.id] : null
                    const isHover = hovered?.id === d.id
                    const meta = divMeta(d.division)

                    // Image 1 exact styling: pastel base tint, rich saturated color on visited
                    let fill = meta.base
                    let stroke = meta.stroke

                    if (isVisited) {
                      fill = meta.active
                      stroke = '#ffffff'
                    }

                    if (isHover) {
                      fill = isVisited ? '#065f46' : '#dcfce7'
                    }

                    return (
                      <g
                        key={d.id}
                        onClick={() => toggleDistrict(d.id)}
                        onMouseEnter={(e) => {
                          setHovered(d)
                          setMousePos({ x: e.clientX, y: e.clientY })
                        }}
                        onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setHovered(null)}
                        className="cursor-pointer transition-all duration-200"
                        style={{ outline: 'none' }}
                      >
                        {/* Photo fill if uploaded */}
                        {photoUrl && (
                          <image
                            href={photoUrl}
                            clipPath={`url(#clip-${d.id})`}
                            x={d.cx - 50}
                            y={d.cy - 50}
                            width="100"
                            height="100"
                            preserveAspectRatio="xMidYMid slice"
                          />
                        )}

                        {/* District boundary polygon */}
                        <path
                          d={d.d}
                          fill={photoUrl ? 'transparent' : fill}
                          stroke={stroke}
                          strokeWidth={isHover ? 2 : isVisited ? 1.4 : 0.9}
                          strokeLinejoin="round"
                          className="transition-colors duration-200"
                        />

                        {/* Visited Red Pin & District Name (Image 1 Style) */}
                        {isVisited && (
                          <g pointerEvents="none">
                            <circle
                              cx={d.cx}
                              cy={d.cy}
                              r="3.5"
                              fill="#ef4444"
                              stroke="#ffffff"
                              strokeWidth="1.2"
                            />
                            <text
                              x={d.cx}
                              y={d.cy - 7}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="9.5"
                              fontWeight="800"
                              style={{
                                paintOrder: 'stroke',
                                stroke: '#064e3b',
                                strokeWidth: '2.5px',
                                strokeLinecap: 'round',
                                strokeLinejoin: 'round',
                                fontFamily: 'system-ui, -apple-system, sans-serif',
                              }}
                            >
                              {d.name}
                            </text>
                          </g>
                        )}
                      </g>
                    )
                  })}
                </g>

                {/* ── Bottom Section (Exact Image 1 Footer) ── */}
                <g transform="translate(40, 700)">
                  <line x1="0" y1="0" x2="520" y2="0" stroke="#e5ded0" strokeWidth="1.5" />

                  {/* Left stats text */}
                  <text x="0" y="24" fill="#1f2937" fontSize="13" fontWeight="800">
                    {percentage}% of Bangladesh Explored
                  </text>

                  {/* Right stats text */}
                  <text x="520" y="24" textAnchor="end" fill="#6b7280" fontSize="12" fontWeight="600">
                    {visitedCount} Districts • {visitedDivisionsCount} of 8 Divisions
                  </text>

                  {/* Progress bar track */}
                  <rect x="0" y="32" width="520" height="7" rx="3.5" fill="#e5ded0" />
                  <rect
                    x="0"
                    y="32"
                    width={Math.max(10, (520 * percentage) / 100)}
                    height="7"
                    rx="3.5"
                    fill="#047857"
                  />

                  {/* Branding slogan */}
                  <text x="0" y="56" fill="#6b7280" fontSize="10" fontWeight="500">
                    Keep exploring Bangladesh with BD Tourist Planner 🌴
                  </text>
                  <text x="520" y="56" textAnchor="end" fill="#6b7280" fontSize="10" fontWeight="700">
                    BD Tourist Planner • touristplanner.bd
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden file input for photo uploads */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Floating Hover Tooltip */}
      {hovered && (
        <div
          className="pointer-events-none fixed z-50 rounded-xl bg-slate-900/95 px-3 py-2 text-white shadow-xl backdrop-blur border border-white/10 text-xs"
          style={{ left: mousePos.x + 14, top: mousePos.y - 12 }}
        >
          <p className="font-bold text-sm">{hovered.name}</p>
          <p className="text-[11px] text-slate-300">{hovered.division} Division</p>
          <p className="text-[10px] text-emerald-400 mt-0.5">
            {visited[hovered.id] ? '✅ Visited' : '👆 Click to mark visited'}
          </p>
        </div>
      )}
    </div>
  )
}
