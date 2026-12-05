import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api'
import DigitalTicketCard from '../components/DigitalTicketCard'
import TicketBookingModal from '../components/TicketBookingModal'
import { Badge, Notice, PageHeader } from '../components/ui'
import { BOOKING_PORTALS, ORIGINS, TRANSPORT_ROUTES } from '../data/transportRoutes'
import { fmtDate, fmtMoney } from '../lib/format'
import {
  buildWhatsAppShareUrl,
  evaluateWeatherAdvisory,
  loadBookings,
  saveBookings,
} from '../lib/transportBooking'

export const route = { path: '/transport', access: 'public', nav: 'Transport', navOrder: 35 }

const MODE_META = {
  train: { label: 'Train', icon: '🚆', tone: 'green', border: 'border-emerald-200', bg: 'bg-emerald-50/50' },
  bus: { label: 'Bus', icon: '🚌', tone: 'amber', border: 'border-amber-200', bg: 'bg-amber-50/40' },
  launch: { label: 'Launch / Ship', icon: '🛳️', tone: 'blue', border: 'border-sky-200', bg: 'bg-sky-50/40' },
  air: { label: 'Flight', icon: '✈️', tone: 'slate', border: 'border-indigo-200', bg: 'bg-indigo-50/40' },
}

const SAFETY_TONE = {
  'Very High': 'green',
  High: 'blue',
  Moderate: 'amber',
}

const safetyRank = (s) => ({ 'Very High': 3, High: 2, Moderate: 1 }[s] || 1)

export default function Transport() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFrom = searchParams.get('from') || 'Dhaka'
  const initialTo = searchParams.get('to') || ''

  const [from, setFrom] = useState(ORIGINS.includes(initialFrom) ? initialFrom : 'Dhaka')
  const [routeId, setRouteId] = useState('')
  const [modeFilter, setModeFilter] = useState('all')
  const [sortBy, setSortBy] = useState('cheapest')
  const [portalFilter, setPortalFilter] = useState('all')
  const [bookings, setBookings] = useState(() => loadBookings())
  const [bookingOption, setBookingOption] = useState(null)
  const [previewTicket, setPreviewTicket] = useState(null)
  const [routeWeather, setRouteWeather] = useState(null)
  const [paymentBanner, setPaymentBanner] = useState(null)

  const routesForOrigin = useMemo(
    () => TRANSPORT_ROUTES.filter((r) => r.from === from),
    [from]
  )

  useEffect(() => {
    if (!routesForOrigin.length) return
    if (initialTo) {
      const q = initialTo.toLowerCase()
      const matched = routesForOrigin.find(
        (r) =>
          r.to.toLowerCase().includes(q) ||
          r.aliases?.some((a) => a.toLowerCase().includes(q) || q.includes(a.toLowerCase()))
      )
      if (matched) {
        setRouteId(matched.id)
        return
      }
    }
    if (!routesForOrigin.some((r) => r.id === routeId)) {
      setRouteId(routesForOrigin[0].id)
    }
  }, [from, initialTo, routesForOrigin, routeId])

  const activeRoute = useMemo(
    () => routesForOrigin.find((r) => r.id === routeId) || routesForOrigin[0],
    [routesForOrigin, routeId]
  )

  const insights = useMemo(() => {
    if (!activeRoute?.options?.length) return null
    const opts = activeRoute.options
    const cheapest = [...opts].sort((a, b) => a.minFare - b.minFare)[0]
    const fastest = [...opts].sort((a, b) => a.durationMinutes - b.durationMinutes)[0]
    const bestValue = [...opts].sort(
      (a, b) =>
        safetyRank(b.safetyScore) * 100 -
        b.minFare * 0.05 -
        (safetyRank(a.safetyScore) * 100 - a.minFare * 0.05)
    )[0]
    return { cheapest, fastest, bestValue }
  }, [activeRoute])

  const filteredOptions = useMemo(() => {
    if (!activeRoute) return []
    const list =
      modeFilter === 'all'
        ? activeRoute.options
        : activeRoute.options.filter((o) => o.mode === modeFilter)

    return [...list].sort((a, b) => {
      if (sortBy === 'fastest') return a.durationMinutes - b.durationMinutes
      if (sortBy === 'safest') return safetyRank(b.safetyScore) - safetyRank(a.safetyScore) || a.minFare - b.minFare
      return a.minFare - b.minFare
    })
  }, [activeRoute, modeFilter, sortBy])

  const filteredPortals = useMemo(
    () => (portalFilter === 'all' ? BOOKING_PORTALS : BOOKING_PORTALS.filter((p) => p.mode === portalFilter)),
    [portalFilter]
  )

  const handleRouteSelect = (id) => {
    setRouteId(id)
    setModeFilter('all')
    const picked = routesForOrigin.find((r) => r.id === id)
    if (picked) {
      setSearchParams({ from, to: picked.to })
    }
  }

  // Fetch destination live weather when route changes to power Weather-Transport advisories
  useEffect(() => {
    if (!activeRoute?.to) return
    let cancelled = false
    const queryName = activeRoute.aliases?.[0] || activeRoute.to
    api
      .get('/destinations', { params: { search: queryName, limit: 3 } })
      .then((res) => {
        const dest = res.data?.data?.[0]
        if (!dest?.id || cancelled) {
          if (!cancelled) setRouteWeather(null)
          return null
        }
        return api.get(`/destinations/${dest.id}/weather`)
      })
      .then((wRes) => {
        if (!cancelled) setRouteWeather(wRes?.data || null)
      })
      .catch(() => {
        if (!cancelled) setRouteWeather(null)
      })
    return () => {
      cancelled = true
    }
  }, [activeRoute])

  const routeAdvisory = useMemo(() => {
    if (!routeWeather) return null
    const preferredMode = modeFilter !== 'all' ? modeFilter : insights?.bestValue?.mode || 'bus'
    return evaluateWeatherAdvisory(routeWeather, preferredMode, '')
  }, [routeWeather, modeFilter, insights])

  // Sync server-backed SSLCommerz bookings and handle gateway return callbacks (?payment=...)
  useEffect(() => {
    let cancelled = false
    const paymentState = searchParams.get('payment')
    const tranId = searchParams.get('tranId')

    api
      .get('/payments/sslcommerz/bookings')
      .then((res) => {
        if (cancelled || !Array.isArray(res.data?.bookings)) return
        setBookings(res.data.bookings)
        saveBookings(res.data.bookings)
      })
      .catch(() => {})

    if (paymentState === 'success' && tranId) {
      api
        .get(`/payments/sslcommerz/booking/${encodeURIComponent(tranId)}`)
        .then((res) => {
          if (cancelled || !res.data?.booking) return
          const verified = res.data.booking
          setPreviewTicket(verified)
          setPaymentBanner({
            tone: 'good',
            message: `SSLCommerz Sandbox Payment Confirmed! PNR: ${verified.pnr} · Ticket ID: ${verified.ticketId}`,
          })
          setBookings((prev) => {
            const merged = [verified, ...prev.filter((b) => b.tranId !== verified.tranId)]
            saveBookings(merged)
            return merged
          })
        })
        .catch(() => {
          if (!cancelled) {
            setPaymentBanner({
              tone: 'warn',
              message: `Payment returned for ${tranId}, but server verification could not be loaded.`,
            })
          }
        })
        .finally(() => {
          if (!cancelled) setSearchParams({}, { replace: true })
        })
    } else if (paymentState === 'fail') {
      setPaymentBanner({
        tone: 'bad',
        message: 'SSLCommerz Sandbox payment failed. No ticket was issued — you can retry anytime.',
      })
      setSearchParams({}, { replace: true })
    } else if (paymentState === 'cancel') {
      setPaymentBanner({
        tone: 'warn',
        message: 'SSLCommerz Sandbox checkout was cancelled by user.',
      })
      setSearchParams({}, { replace: true })
    }

    return () => {
      cancelled = true
    }
  }, [searchParams, setSearchParams])

  const handleCancelBooking = (ticket) => {
    setBookings((prev) => {
      const updated = prev.map((b) =>
        b.ticketId === ticket.ticketId ? { ...b, status: 'CANCELLED' } : b
      )
      saveBookings(updated)
      return updated
    })
    if (ticket.tranId) {
      api.patch(`/payments/sslcommerz/booking/${encodeURIComponent(ticket.tranId)}/cancel`).catch(() => {})
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
        <PageHeader
          title="Smart Transport & SSLCommerz Sandbox Ticketing"
          subtitle="Compare bus, train, launch, and air fares across Bangladesh — select seats and complete real SSLCommerz Sandbox checkout for Digital E-Tickets."
        >
          {bookings.length > 0 && (
            <a
              href="#my-booked-tickets"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
            >
              🎫 My Booked Tickets ({bookings.filter((b) => b.status === 'CONFIRMED').length})
            </a>
          )}
        </PageHeader>

        {paymentBanner && (
          <Notice tone={paymentBanner.tone}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><strong>{paymentBanner.message}</strong></span>
              <button
                type="button"
                onClick={() => setPaymentBanner(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </Notice>
        )}

        {/* Safety Notice */}
        <Notice tone="info">
          <strong>SSLCommerz Sandbox Integration + Official Portals:</strong> Click <strong>💳 Book &amp; Pay (SSLCommerz)</strong> on any route to choose your seats, connect to SSLCommerz Sandbox (bKash / Nagad / Cards), and receive a verified QR Digital E-Ticket. Official operator links (like{' '}
          <a href="https://eticket.railway.gov.bd/" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            eticket.railway.gov.bd
          </a>
          ) are also listed for live production bookings.
        </Notice>

      {/* Route & Filter Controls */}
      <section className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="origin">From (Origin)</label>
            <select
              id="origin"
              className="input"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                setSearchParams({ from: e.target.value })
              }}
            >
              {ORIGINS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="destRoute">To (Destination)</label>
            <select
              id="destRoute"
              className="input"
              value={activeRoute?.id || ''}
              onChange={(e) => handleRouteSelect(e.target.value)}
            >
              {routesForOrigin.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.to} (~{r.distanceKm} km)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="modeFilter">Transport Mode</label>
            <select
              id="modeFilter"
              className="input"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
            >
              <option value="all">All Available Modes</option>
              <option value="train">🚆 Train (Rail)</option>
              <option value="bus">🚌 Bus (Coach)</option>
              <option value="launch">🛳️ Launch / Ship</option>
              <option value="air">✈️ Domestic Air</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="sortBy">Priority</label>
            <select
              id="sortBy"
              className="input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="cheapest">Lowest Cost First</option>
              <option value="fastest">Fastest Travel Time</option>
              <option value="safest">Highest Safety &amp; Value</option>
            </select>
          </div>
        </div>

        {/* Quick Destination Pills */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Popular routes:</span>
          {routesForOrigin.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleRouteSelect(r.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                activeRoute?.id === r.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              {r.from} → {r.to}
            </button>
          ))}
        </div>
      </section>

      {/* Selected Route Summary & 3 Picks */}
      {activeRoute && insights && (
        <>
          <section className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {activeRoute.from} → {activeRoute.to}
                  <span className="ml-2 text-sm font-medium text-emerald-700">
                    (~{activeRoute.distanceKm} km)
                  </span>
                </h2>
                <p className="mt-1 text-sm text-slate-700">{activeRoute.summary}</p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-white/80 px-4 py-2.5 text-sm text-slate-700 ring-1 ring-emerald-200/70">
              <strong className="text-emerald-800">Money-Saving Tip:</strong> {activeRoute.budgetTip}
            </div>

            {routeAdvisory && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-sky-50/90 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-sky-200">
                <span className="text-lg">{routeAdvisory.icon}</span>
                <div className="flex-1">
                  <strong className="text-sky-900">Weather-Synced Travel Check ({routeAdvisory.headline}):</strong>{' '}
                  {routeAdvisory.message}
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-emerald-100">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Cheapest Option</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {MODE_META[insights.cheapest.mode].icon} {MODE_META[insights.cheapest.mode].label} · from {fmtMoney(insights.cheapest.minFare)}
                </p>
                <p className="text-xs text-slate-500">{insights.cheapest.duration}</p>
              </div>

              <div className="rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-sky-100">
                <p className="text-xs font-bold uppercase tracking-wide text-sky-700">Fastest Option</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {MODE_META[insights.fastest.mode].icon} {MODE_META[insights.fastest.mode].label} · {insights.fastest.duration}
                </p>
                <p className="text-xs text-slate-500">From {fmtMoney(insights.fastest.minFare)}</p>
              </div>

              <div className="rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-amber-100">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Best Safe Value</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {MODE_META[insights.bestValue.mode].icon} {MODE_META[insights.bestValue.mode].label} · {insights.bestValue.safetyScore} Safety
                </p>
                <p className="text-xs text-slate-500">
                  {fmtMoney(insights.bestValue.minFare)} – {fmtMoney(insights.bestValue.maxFare)}
                </p>
              </div>
            </div>
          </section>

          {/* Detailed Mode Options */}
          {filteredOptions.length === 0 ? (
            <div className="card text-center text-slate-600">
              No {modeFilter} service is available directly for {activeRoute.from} → {activeRoute.to}.
              <button className="btn-secondary ml-3" onClick={() => setModeFilter('all')}>
                Show all available modes
              </button>
            </div>
          ) : (
            <section className="space-y-4">
              {filteredOptions.map((opt) => {
                const meta = MODE_META[opt.mode]
                const isCheapest = opt === insights.cheapest
                const isFastest = opt === insights.fastest
                return (
                  <article key={`${opt.mode}-${opt.serviceName}`} className={`card border-2 ${meta.border}`}>
                    {/* Header row */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-2xl">{meta.icon}</span>
                          <h3 className="text-lg font-bold text-slate-900">{opt.serviceName}</h3>
                          <Badge tone={SAFETY_TONE[opt.safetyScore]}>{opt.safetyScore} Safety</Badge>
                          {isCheapest && <Badge tone="green">Cheapest</Badge>}
                          {isFastest && <Badge tone="blue">Fastest</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{opt.routePath}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Travel Time: <strong>{opt.duration}</strong> · Operators: {opt.operators.join(', ')}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xs uppercase tracking-wide text-slate-500">One-Way Fare Range</p>
                        <p className="text-2xl font-extrabold text-emerald-700">
                          {fmtMoney(opt.minFare)} – {fmtMoney(opt.maxFare)}
                        </p>
                      </div>
                    </div>

                    {/* Class-wise fare breakdown table */}
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="text-xs uppercase text-slate-500">
                          <tr>
                            <th className="py-1.5 pr-4">Seat / Cabin Class</th>
                            <th className="py-1.5 pr-4">Estimated Fare</th>
                            <th className="py-1.5">Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {opt.classes.map((cls) => (
                            <tr key={cls.name} className="border-t border-slate-100">
                              <td className="py-2 pr-4 font-medium text-slate-800">{cls.name}</td>
                              <td className="py-2 pr-4 font-semibold text-emerald-700">
                                {fmtMoney(cls.fareMin)}
                                {cls.fareMax !== cls.fareMin ? ` – ${fmtMoney(cls.fareMax)}` : ''}
                              </td>
                              <td className="py-2 text-slate-600">{cls.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Safety advice + In-App Sandbox Booking & Official Portal buttons */}
                    <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 ${meta.bg}`}>
                      <p className="min-w-[220px] flex-1 text-xs text-slate-700">
                        <strong className="text-slate-900">Safety Advice:</strong> {opt.safetyTips}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setBookingOption(opt)}
                          className="btn-primary whitespace-nowrap text-xs shadow-sm"
                        >
                          💳 Book &amp; Pay (SSLCommerz)
                        </button>
                        {opt.bookingLinks.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary whitespace-nowrap px-3 py-2 text-xs"
                          >
                            {link.label} ↗
                          </a>
                        ))}
                      </div>
                    </div>
                  </article>
                )
              })}
            </section>
          )}
        </>
      )}

      {/* My Booked Tickets (In-App Sandbox History) */}
      <section id="my-booked-tickets" className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Booked Tickets (In-App Sandbox)</h2>
            <p className="text-xs text-slate-500">
              Tickets booked inside this website are saved automatically with QR verification and print/PDF support.
            </p>
          </div>
          {bookings.length > 0 && (
            <Badge tone="green">
              {bookings.filter((b) => b.status === 'CONFIRMED').length} Active Ticket(s)
            </Badge>
          )}
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
            No tickets booked yet. Click <strong>💳 Book &amp; Pay (SSLCommerz)</strong> on any transport option above to select your seats and pay via SSLCommerz Sandbox!
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const isConfirmed = b.status === 'CONFIRMED'
              const meta = MODE_META[b.mode] || MODE_META.bus
              return (
                <div
                  key={b.ticketId}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{meta.icon}</span>
                      <span className="font-bold text-slate-900">
                        {b.from} → {b.to}
                      </span>
                      <Badge tone={isConfirmed ? 'green' : 'red'}>{b.status}</Badge>
                      {b.emailStatus === 'SENT' && <Badge tone="blue">📧 Emailed</Badge>}
                      <span className="font-mono text-xs font-semibold text-slate-500">PNR: {b.pnr}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {b.operator} · {b.className} · <strong>{fmtDate(b.travelDate)}</strong> ({b.slotLabel})
                    </p>
                    <p className="text-xs text-slate-600">
                      Passenger: <strong>{b.passengerName}</strong> · Seats:{' '}
                      <strong className="text-emerald-700">{b.seats.join(', ')}</strong> · Paid:{' '}
                      <strong className="text-emerald-700">{fmtMoney(b.totalFare)}</strong> ({b.paymentProviderName})
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewTicket(b)}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      View / Print E-Ticket
                    </button>
                    <a
                      href={buildWhatsAppShareUrl(b)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-green-300 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 transition hover:bg-green-100"
                    >
                      💬 WhatsApp
                    </a>
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b)}
                        className="btn-secondary px-3 py-1.5 text-xs text-red-600 hover:border-red-300 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* All Official Booking Portals Directory */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Verified Ticket Booking Websites (Bangladesh)</h2>
            <p className="text-xs text-slate-500">
              Official airline, railway, bus, and inland launch ticketing portals so travelers do not have to search manually.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['all', 'train', 'bus', 'launch', 'air'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPortalFilter(m)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  portalFilter === m
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {m === 'all' ? 'All Portals' : MODE_META[m].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPortals.map((p) => (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-emerald-400 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                    {MODE_META[p.mode].icon} {p.name}
                  </span>
                  <Badge tone="green">Official</Badge>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{p.tagline}</p>
              </div>
              <p className="mt-3 text-xs font-semibold text-emerald-700 group-hover:underline">
                Visit Portal ↗
              </p>
            </a>
          ))}
        </div>
      </section>
      </div>

      {/* In-App Seat Selection & SSLCommerz Sandbox Checkout Modal */}
      {bookingOption && activeRoute && (
        <TicketBookingModal
          routeInfo={activeRoute}
          option={bookingOption}
          weatherData={routeWeather}
          existingBookings={bookings}
          onClose={() => setBookingOption(null)}
        />
      )}

      {/* Saved Digital E-Ticket Viewer Modal */}
      {previewTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Digital E-Ticket Preview"
        >
          <div className="w-full max-w-2xl space-y-3 rounded-2xl bg-white p-4 shadow-2xl">
            <div className="no-print flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Digital E-Ticket · {previewTicket.pnr}</h3>
              <button
                type="button"
                onClick={() => setPreviewTicket(null)}
                className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
              >
                ✕ Close
              </button>
            </div>
            <DigitalTicketCard
              booking={previewTicket}
              onPrint={() => window.print()}
              onBookingUpdated={(updated) => {
                setPreviewTicket(updated)
                setBookings((prev) => {
                  const next = prev.map((item) => (item.tranId === updated.tranId ? updated : item))
                  saveBookings(next)
                  return next
                })
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
