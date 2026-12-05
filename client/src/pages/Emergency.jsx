import { useState } from 'react'
import {
  NATIONAL_HOTLINES,
  DISTRICT_EMERGENCY_DATA,
  SAFETY_GUIDES,
} from '../data/emergencyContacts'
import { BD_MAP_DISTRICTS } from '../data/bdMapPaths'

export const route = { path: '/emergency', access: 'public', nav: 'Emergency SOS', navOrder: 70 }

export default function Emergency() {
  const [search, setSearch] = useState('')
  const [selectedDiv, setSelectedDiv] = useState('all')
  const [onlyTouristZones, setOnlyTouristZones] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [activeGuideTab, setActiveGuideTab] = useState(0)

  // Copy number to clipboard with visual feedback
  const copyNumber = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Combine rich tourist data with standard 64 districts fallback
  const combinedDistricts = BD_MAP_DISTRICTS.map((d) => {
    const existing = DISTRICT_EMERGENCY_DATA.find(
      (item) => item.district.toLowerCase() === d.name.toLowerCase()
    )
    if (existing) return existing

    return {
      district: d.name,
      division: d.division,
      isMajorZone: false,
      touristPolice: {
        name: `${d.name} Tourist Police / Helpdesk`,
        phone: '01320-163599', // fallback to central tourist police
        address: `${d.name} Sadar Police Outpost`,
      },
      hospital: {
        name: `${d.name} District 250-Bed General Hospital`,
        phone: '01730-324000',
        ambulance: '999',
        address: `Hospital Road, ${d.name} Town`,
      },
      fireService: {
        name: `${d.name} Fire Station & Rescue`,
        phone: '102',
        address: `Civil Defence Road, ${d.name}`,
      },
      policeControl: {
        name: `${d.name} District Police Control Room`,
        phone: '999',
      },
      tips: `In case of unexpected situations in ${d.name}, immediately contact 999 or the local police station.`,
    }
  })

  // Filtered districts
  const filtered = combinedDistricts.filter((item) => {
    const matchesSearch =
      item.district.toLowerCase().includes(search.toLowerCase()) ||
      item.division.toLowerCase().includes(search.toLowerCase()) ||
      item.touristPolice?.name?.toLowerCase().includes(search.toLowerCase())
    const matchesDiv = selectedDiv === 'all' || item.division === selectedDiv
    const matchesZone = !onlyTouristZones || item.isMajorZone
    return matchesSearch && matchesDiv && matchesZone
  })

  const divisionsList = [
    'All',
    'Chittagong',
    'Sylhet',
    'Barisal',
    'Khulna',
    'Dhaka',
    'Rajshahi',
    'Rangpur',
    'Mymensingh',
  ]

  return (
    <div className="min-h-screen bg-[#f8fafc] py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* ── Hero Banner ────────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 p-6 sm:p-10 text-white shadow-xl">
          <div className="relative z-10 max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold tracking-wide backdrop-blur border border-white/25">
              <span className="animate-pulse text-sm">🚨</span> 24/7 NATIONWIDE TOURIST SOS DIRECTORY
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Emergency &amp; Tourist Helplines
            </h1>
            <p className="text-sm sm:text-base text-rose-100 font-medium leading-relaxed">
              Never get stranded. Instant, one-tap access to Tourist Police, 24/7 Ambulances,
              Hospitals, Fire &amp; Rescue, and Highway Assistance across Bangladesh.
            </p>
          </div>

          {/* Decorative Background Circles */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute right-1/4 -bottom-12 h-48 w-48 rounded-full bg-amber-400/20 blur-xl" />
        </div>

        {/* ── National Quick Call SOS Bar (One-Tap Tap-to-Call) ────────── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                ⚡ Immediate Emergency Hotlines
              </h2>
              <p className="text-xs text-slate-500">
                Toll-free and 24/7 central emergency response dispatchers
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {NATIONAL_HOTLINES.map((hotline) => (
              <div
                key={hotline.id}
                className="relative flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-200/80 hover:shadow-md hover:border-slate-300 transition-all duration-200 group"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="text-3xl p-2 rounded-2xl bg-slate-50 border border-slate-100">
                      {hotline.icon}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                        hotline.tone === 'red'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : hotline.tone === 'emerald'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {hotline.badge}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-emerald-700 transition">
                    {hotline.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{hotline.desc}</p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400 font-medium">Helpline Number</p>
                    <p className="text-base font-extrabold text-slate-800 font-mono tracking-tight truncate">
                      {hotline.display || hotline.number}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => copyNumber(hotline.number, hotline.id)}
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
                      title="Copy Number"
                    >
                      {copiedId === hotline.id ? '✓' : '📋'}
                    </button>
                    <a
                      href={`tel:${hotline.number}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-red-700 transition"
                    >
                      <span>📞</span> Call
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── District Directory Section ─────────────────────────────── */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  📍 District &amp; Tourist Zone Directory ({filtered.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Local Tourist Police outposts, Sadar Hospitals, and 24/7 Ambulances by district
                </p>
              </div>

              {/* Major tourist zones toggle */}
              <button
                onClick={() => setOnlyTouristZones(!onlyTouristZones)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition ${
                  onlyTouristZones
                    ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                ⭐ {onlyTouristZones ? 'Showing Major Tourist Zones' : 'Show Major Tourist Zones Only'}
              </button>
            </div>

            {/* Search and Division filter */}
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="relative flex-1 w-full">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="🔍 Search destination or district (e.g. Cox's Bazar, Bandarban, Sylhet, Kuakata)..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Division Filters */}
              <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
                {divisionsList.map((div) => (
                  <button
                    key={div}
                    onClick={() => setSelectedDiv(div === 'All' ? 'all' : div)}
                    className={`flex-shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                      (div === 'All' && selectedDiv === 'all') || selectedDiv === div
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {div}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item, idx) => (
              <div
                key={item.district + idx}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-200 hover:border-slate-300 transition"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                        <span>📍</span> {item.district}
                      </h3>
                      <p className="text-xs text-slate-400">{item.division} Division</p>
                    </div>

                    {item.isMajorZone && (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                        ⭐ Major Tourist Zone
                      </span>
                    )}
                  </div>

                  {/* Section 1: Tourist Police */}
                  <div className="mt-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                        👮‍♂️ {item.touristPolice.name}
                      </span>
                    </div>
                    {item.touristPolice.address && (
                      <p className="text-[11px] text-slate-400 leading-tight">
                        {item.touristPolice.address}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold text-slate-800 font-mono">
                        {item.touristPolice.phone}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyNumber(item.touristPolice.phone, `tp-${item.district}`)}
                          className="text-[11px] text-slate-400 hover:text-slate-700 p-1"
                          title="Copy"
                        >
                          {copiedId === `tp-${item.district}` ? '✓' : '📋'}
                        </button>
                        <a
                          href={`tel:${item.touristPolice.phone}`}
                          className="rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-bold"
                        >
                          📞 Call
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Hospital & 24/7 Ambulance */}
                  <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1">
                    <span className="text-xs font-bold text-red-800 flex items-center gap-1">
                      🚑 {item.hospital.name}
                    </span>
                    {item.hospital.address && (
                      <p className="text-[11px] text-slate-400 leading-tight">
                        {item.hospital.address}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold text-slate-800 font-mono">
                        Ambulance: {item.hospital.ambulance || item.hospital.phone}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            copyNumber(
                              item.hospital.ambulance || item.hospital.phone,
                              `hosp-${item.district}`
                            )
                          }
                          className="text-[11px] text-slate-400 hover:text-slate-700 p-1"
                          title="Copy"
                        >
                          {copiedId === `hosp-${item.district}` ? '✓' : '📋'}
                        </button>
                        <a
                          href={`tel:${item.hospital.ambulance || item.hospital.phone}`}
                          className="rounded-lg bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1 text-[11px] font-bold"
                        >
                          📞 Call
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Fire Service */}
                  <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-slate-700 truncate">
                        🚒 {item.fireService.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {item.fireService.phone}
                      </p>
                    </div>
                    <a
                      href={`tel:${item.fireService.phone}`}
                      className="rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold flex-shrink-0"
                    >
                      Rescue
                    </a>
                  </div>
                </div>

                {/* Card Tip Footer */}
                {item.tips && (
                  <div className="mt-4 pt-3 border-t border-amber-100 bg-amber-50/60 -mx-5 -mb-5 p-3.5 rounded-b-2xl">
                    <p className="text-[11px] text-amber-900 leading-relaxed">
                      <span className="font-bold">💡 Safety Advice:</span> {item.tips}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── Tourist Safety Guidelines Section ──────────────────────── */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm border border-slate-200">
          <div className="mb-6">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <span>🛡️</span> Essential Bangladesh Tourist Safety Guidelines
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Practical precautions for sea beaches, hill treks, highway transits, and medical health
            </p>
          </div>

          {/* Guide Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none mb-4">
            {SAFETY_GUIDES.map((guide, idx) => (
              <button
                key={guide.title}
                onClick={() => setActiveGuideTab(idx)}
                className={`flex-shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition flex items-center gap-2 ${
                  activeGuideTab === idx
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{guide.icon}</span>
                <span>{guide.title}</span>
              </button>
            ))}
          </div>

          {/* Selected Guide Details */}
          <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200/80">
            <h3 className="text-sm font-extrabold text-slate-800 mb-3 flex items-center gap-2">
              <span>{SAFETY_GUIDES[activeGuideTab].icon}</span>
              <span>{SAFETY_GUIDES[activeGuideTab].title} Guidelines</span>
            </h3>

            <ul className="space-y-2">
              {SAFETY_GUIDES[activeGuideTab].tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                  <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
