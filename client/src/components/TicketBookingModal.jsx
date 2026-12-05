import { useEffect, useMemo, useState } from 'react'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { addDaysStr, fmtMoney, todayStr } from '../lib/format'
import {
  MODE_SLOTS,
  computeUnitFare,
  evaluateWeatherAdvisory,
  getOccupiedSeats,
  getSeatLayout,
} from '../lib/transportBooking'
import { Notice } from './ui'

const STEPS = ['1. Trip & Seats', '2. Passenger Details', '3. SSLCommerz Sandbox', '4. Digital E-Ticket']
const MAX_SEATS = 4
const SSL_CHANNELS = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Visa', 'Mastercard', 'AMEX', 'DBBL Nexus']

export default function TicketBookingModal({
  routeInfo,
  option,
  weatherData,
  existingBookings,
  onClose,
}) {
  const { user } = useAuth()
  const slots = MODE_SLOTS[option.mode] || MODE_SLOTS.bus
  const minDate = todayStr()

  const [step, setStep] = useState(1)
  const [classIdx, setClassIdx] = useState(0)
  const [operator, setOperator] = useState(option.operators?.[0] || option.serviceName)
  const [travelDate, setTravelDate] = useState(() => addDaysStr(minDate, 1))
  const [slotId, setSlotId] = useState(slots[0].id)
  const [selectedSeats, setSelectedSeats] = useState([])
  const [formError, setFormError] = useState('')

  // Passenger fields
  const [passengerName, setPassengerName] = useState(user?.name || '')
  const [passengerPhone, setPassengerPhone] = useState('')
  const [passengerEmail, setPassengerEmail] = useState(user?.email || '')
  const [nidLast4, setNidLast4] = useState('')

  // SSLCommerz Sandbox state
  const [sslStatus, setSslStatus] = useState({ checked: false, configured: false, storeIdMasked: '' })
  const [storeId, setStoreId] = useState(() => sessionStorage.getItem('sslcz_store_id') || '')
  const [storePassword, setStorePassword] = useState(() => sessionStorage.getItem('sslcz_store_passwd') || '')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .get('/payments/sslcommerz/status')
      .then((res) => {
        if (!cancelled) setSslStatus({ checked: true, ...res.data })
      })
      .catch(() => {
        if (!cancelled) setSslStatus({ checked: true, configured: false, storeIdMasked: '', offline: true })
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !processing) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, processing])

  const selectedClass = option.classes[classIdx] || option.classes[0]
  const unitFare = computeUnitFare(selectedClass)
  const activeSlot = slots.find((s) => s.id === slotId) || slots[0]

  const tripKey = `${routeInfo.id}|${option.mode}|${operator}|${selectedClass.name}|${travelDate}|${slotId}`
  const layout = useMemo(() => getSeatLayout(option.mode), [option.mode])
  const occupiedSeats = useMemo(
    () => getOccupiedSeats(tripKey, option.mode, existingBookings),
    [tripKey, option.mode, existingBookings]
  )

  const advisory = useMemo(
    () => evaluateWeatherAdvisory(weatherData, option.mode, travelDate),
    [weatherData, option.mode, travelDate]
  )

  const totalFare = unitFare * selectedSeats.length

  const toggleSeat = (seatId) => {
    if (occupiedSeats.has(seatId)) return
    setFormError('')
    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) return prev.filter((s) => s !== seatId)
      if (prev.length >= MAX_SEATS) {
        setFormError(`You can select up to ${MAX_SEATS} seats per booking.`)
        return prev
      }
      return [...prev, seatId]
    })
  }

  const handleTripConfigChange = (updater) => {
    updater()
    setSelectedSeats([])
    setFormError('')
  }

  const goToPassengerStep = () => {
    if (selectedSeats.length === 0) {
      setFormError('Please select at least 1 available seat from the cabin map.')
      return
    }
    setFormError('')
    setStep(2)
  }

  const goToPaymentStep = (e) => {
    e.preventDefault()
    const cleanPhone = passengerPhone.replace(/\s|-/g, '')
    if (passengerName.trim().length < 2) {
      setFormError('Please enter passenger full name.')
      return
    }
    if (!/^01\d{9}$/.test(cleanPhone) && cleanPhone.length < 10) {
      setFormError('Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).')
      return
    }
    setFormError('')
    setStep(3)
  }

  const handleSslCommerzCheckout = async (e) => {
    e.preventDefault()
    if (!sslStatus.configured && (!storeId.trim() || !storePassword.trim())) {
      setFormError('Enter your SSLCommerz Sandbox Store ID & Store Password (or save them in server/.env).')
      return
    }

    setFormError('')
    setProcessing(true)
    try {
      if (storeId.trim()) sessionStorage.setItem('sslcz_store_id', storeId.trim())
      if (storePassword.trim()) sessionStorage.setItem('sslcz_store_passwd', storePassword.trim())

      const { data } = await api.post('/payments/sslcommerz/init', {
        tripKey,
        routeId: routeInfo.id,
        from: routeInfo.from,
        to: routeInfo.to,
        mode: option.mode,
        serviceName: option.serviceName,
        operator,
        className: selectedClass.name,
        travelDate,
        slotId,
        slotLabel: activeSlot.label,
        seats: [...selectedSeats].sort(),
        unitFare,
        totalFare,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
        passengerEmail: passengerEmail.trim(),
        nidLast4: nidLast4.trim(),
        ...(sslStatus.configured
          ? {}
          : { storeId: storeId.trim(), storePassword: storePassword.trim() }),
      })

      if (!data?.gatewayUrl) {
        throw new Error('SSLCommerz did not return a payment gateway URL.')
      }

      // Redirect browser to real SSLCommerz Sandbox hosted checkout page
      window.location.assign(data.gatewayUrl)
    } catch (err) {
      setProcessing(false)
      setFormError(errMsg(err))
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Ticket Booking with SSLCommerz Sandbox"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-indigo-800">
                  SSLCommerz Sandbox Checkout
                </span>
                <span className="text-xs text-slate-500">bKash · Nagad · Cards</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {routeInfo.from} → {routeInfo.to} · {option.serviceName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close booking modal"
            >
              ✕
            </button>
          </div>

          {/* 4-Step Progress Bar */}
          <div className="mt-3 grid grid-cols-4 gap-2">
            {STEPS.map((label, idx) => {
              const sNum = idx + 1
              const active = sNum === step
              const done = sNum < step
              return (
                <div
                  key={label}
                  className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : done
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {label}
                </div>
              )
            })}
          </div>
        </div>

        <div className="space-y-5 p-5">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          {/* STEP 1: Class, Date, Slot & Interactive Seat Map */}
          {step === 1 && (
            <div className="space-y-5">
              {advisory && (
                <Notice tone={advisory.tone}>
                  <div className="flex items-start gap-2.5">
                    <span className="text-xl leading-none">{advisory.icon}</span>
                    <div>
                      <p className="font-semibold">{advisory.headline}</p>
                      <p className="mt-0.5 text-xs">{advisory.message}</p>
                    </div>
                  </div>
                </Notice>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="bk-class">Seat / Cabin Class</label>
                  <select
                    id="bk-class"
                    className="input"
                    value={classIdx}
                    onChange={(e) => handleTripConfigChange(() => setClassIdx(Number(e.target.value)))}
                  >
                    {option.classes.map((cls, i) => (
                      <option key={cls.name} value={i}>
                        {cls.name} — {fmtMoney(computeUnitFare(cls))} / seat
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label" htmlFor="bk-op">Preferred Operator</label>
                  <select
                    id="bk-op"
                    className="input"
                    value={operator}
                    onChange={(e) => handleTripConfigChange(() => setOperator(e.target.value))}
                  >
                    {(option.operators || [option.serviceName]).map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label" htmlFor="bk-date">Departure Date</label>
                  <input
                    id="bk-date"
                    type="date"
                    min={minDate}
                    className="input"
                    value={travelDate}
                    onChange={(e) => handleTripConfigChange(() => setTravelDate(e.target.value))}
                  />
                </div>

                <div>
                  <label className="label" htmlFor="bk-slot">Departure Slot</label>
                  <select
                    id="bk-slot"
                    className="input"
                    value={slotId}
                    onChange={(e) => handleTripConfigChange(() => setSlotId(e.target.value))}
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interactive Seat Map */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Select Your Seats (Max {MAX_SEATS})</h3>
                    <p className="text-xs text-slate-500">{layout.frontLabel}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded border border-slate-300 bg-white" /> Available
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded bg-emerald-600" /> Selected
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded bg-rose-200 ring-1 ring-rose-300" /> Booked
                    </span>
                  </div>
                </div>

                <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="mb-3 rounded-lg bg-slate-100 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    ▲ {layout.frontLabel} ▲
                  </div>
                  <div className="space-y-2">
                    {layout.rows.map((row) => (
                      <div key={row.rowNum} className="flex items-center justify-center gap-3">
                        <div className="flex gap-1.5">
                          {row.left.map((seatId) => {
                            const isBooked = occupiedSeats.has(seatId)
                            const isSelected = selectedSeats.includes(seatId)
                            return (
                              <button
                                key={seatId}
                                type="button"
                                disabled={isBooked}
                                onClick={() => toggleSeat(seatId)}
                                className={`h-9 w-11 rounded-lg font-mono text-xs font-bold transition ${
                                  isBooked
                                    ? 'cursor-not-allowed bg-rose-100 text-rose-400 line-through ring-1 ring-rose-200'
                                    : isSelected
                                      ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:bg-emerald-50'
                                }`}
                              >
                                {seatId}
                              </button>
                            )
                          })}
                        </div>
                        <span className="w-6 text-center text-[10px] font-semibold text-slate-300">AISLE</span>
                        <div className="flex gap-1.5">
                          {row.right.map((seatId) => {
                            const isBooked = occupiedSeats.has(seatId)
                            const isSelected = selectedSeats.includes(seatId)
                            return (
                              <button
                                key={seatId}
                                type="button"
                                disabled={isBooked}
                                onClick={() => toggleSeat(seatId)}
                                className={`h-9 w-11 rounded-lg font-mono text-xs font-bold transition ${
                                  isBooked
                                    ? 'cursor-not-allowed bg-rose-100 text-rose-400 line-through ring-1 ring-rose-200'
                                    : isSelected
                                      ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:bg-emerald-50'
                                }`}
                              >
                                {seatId}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-200">
                <div>
                  <p className="text-xs text-slate-600">
                    Selected Seats:{' '}
                    <strong className="text-slate-900">
                      {selectedSeats.length ? selectedSeats.join(', ') : 'None yet'}
                    </strong>
                  </p>
                  <p className="text-base font-extrabold text-emerald-800">
                    Total Fare: {fmtMoney(totalFare)}{' '}
                    <span className="text-xs font-normal text-slate-600">
                      ({selectedSeats.length} × {fmtMoney(unitFare)})
                    </span>
                  </p>
                </div>
                <button type="button" onClick={goToPassengerStep} className="btn-primary">
                  Continue to Passenger Details →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Passenger Details */}
          {step === 2 && (
            <form onSubmit={goToPaymentStep} className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 ring-1 ring-slate-200">
                <strong>Trip Summary:</strong> {routeInfo.from} → {routeInfo.to} · {operator} ({selectedClass.name}) ·{' '}
                {travelDate} · {activeSlot.label} · Seats:{' '}
                <strong className="text-emerald-700">{selectedSeats.join(', ')}</strong> ·{' '}
                <strong className="text-emerald-700">{fmtMoney(totalFare)}</strong>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="p-name">Passenger Full Name *</label>
                  <input
                    id="p-name"
                    className="input"
                    required
                    placeholder="e.g. Rubaiyat Ratul"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="p-phone">Mobile Number (for E-Ticket SMS) *</label>
                  <input
                    id="p-phone"
                    className="input"
                    required
                    placeholder="017XXXXXXXX"
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="p-email">Email Address (for Auto E-Ticket via Gmail)</label>
                  <input
                    id="p-email"
                    type="email"
                    className="input"
                    placeholder="yourname@gmail.com"
                    value={passengerEmail}
                    onChange={(e) => setPassengerEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="p-nid">NID / Passport Last 4 Digits (optional)</label>
                  <input
                    id="p-nid"
                    maxLength={4}
                    className="input"
                    placeholder="e.g. 8421"
                    value={nidLast4}
                    onChange={(e) => setNidLast4(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                  ← Back to Seats
                </button>
                <button type="submit" className="btn-primary">
                  Continue to SSLCommerz Checkout ({fmtMoney(totalFare)}) →
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Real SSLCommerz Sandbox Gateway Integration */}
          {step === 3 && (
            <form onSubmit={handleSslCommerzCheckout} className="space-y-4">
              <div className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      SSLCommerz Official Payment Gateway (Sandbox Mode)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Creates a real SSLCommerz v4 checkout session on{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-indigo-700">
                        sandbox.sslcommerz.com
                      </code>{' '}
                      and returns directly to your Digital E-Ticket after payment validation.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      sslStatus.configured
                        ? 'bg-emerald-100 text-emerald-800'
                        : sslStatus.offline
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sslStatus.configured
                      ? `● Connected (${sslStatus.storeIdMasked})`
                      : sslStatus.offline
                        ? '● Backend Server Offline (Port 5000)'
                        : '● Sandbox Credentials Needed'}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SSL_CHANNELS.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200"
                    >
                      {ch}
                    </span>
                  ))}
                  {sslStatus.checked && !sslStatus.offline && (
                    <span
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                        sslStatus.emailConfigured
                          ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                          : 'bg-slate-50 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {sslStatus.emailConfigured
                        ? `📧 Auto-Email Active (${sslStatus.emailUserMasked})`
                        : '📧 Auto-Email Ready (add GMAIL_USER in .env)'}
                    </span>
                  )}
                </div>
              </div>

              {sslStatus.offline && (
                <Notice tone="bad">
                  <strong>Express Backend Not Detected:</strong> Start the backend server (
                  <code>cd server &amp;&amp; npm run dev</code>) on port <code>5000</code> to initiate SSLCommerz Sandbox checkout sessions.
                </Notice>
              )}

              {!sslStatus.configured && !sslStatus.offline && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                  <div className="text-xs text-amber-900">
                    <strong>Enter your SSLCommerz Sandbox Credentials:</strong> Paste the <strong>Store ID</strong> and{' '}
                    <strong>Store Password</strong> from your SSLCommerz Sandbox dashboard email (or add{' '}
                    <code>SSLCZ_STORE_ID</code> &amp; <code>SSLCZ_STORE_PASSWD</code> to <code>server/.env</code> so you don&apos;t need to enter them here).
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="ssl-store-id">Sandbox Store ID *</label>
                      <input
                        id="ssl-store-id"
                        className="input"
                        placeholder="e.g. yourstore65abc..."
                        value={storeId}
                        onChange={(e) => setStoreId(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="ssl-store-pass">Sandbox Store Password *</label>
                      <input
                        id="ssl-store-pass"
                        type="password"
                        className="input"
                        placeholder="e.g. yourstore65abc...@ssl"
                        value={storePassword}
                        onChange={(e) => setStorePassword(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1.5">
                <div className="flex justify-between">
                  <span>Route &amp; Operator</span>
                  <strong className="text-slate-900">{routeInfo.from} → {routeInfo.to} · {operator}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Departure &amp; Seats</span>
                  <strong className="text-slate-900">{travelDate} · Seats: {selectedSeats.join(', ')}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Passenger</span>
                  <strong className="text-slate-900">{passengerName} ({passengerPhone})</strong>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
                  <span className="font-semibold text-slate-900">Total Payable via SSLCommerz</span>
                  <strong className="text-emerald-700">{fmtMoney(totalFare)} BDT</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white">
                <div>
                  <p className="text-xs text-slate-300">Powered by SSLCommerz v4 Sandbox API</p>
                  <p className="text-xl font-extrabold">{fmtMoney(totalFare)}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => setStep(2)}
                    className="rounded-lg border border-slate-600 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={processing || sslStatus.offline}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {processing ? 'Connecting to SSLCommerz...' : `Pay ${fmtMoney(totalFare)} via SSLCommerz ↗`}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
