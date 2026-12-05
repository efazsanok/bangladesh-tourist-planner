import { useMemo, useState } from 'react'
import QRCode from 'qrcode'
import api, { errMsg } from '../api'
import { fmtDate, fmtMoney } from '../lib/format'
import { buildWhatsAppShareUrl } from '../lib/transportBooking'

function QrSvg({ value }) {
  const { viewSize, pathData } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' })
    const size = qr.modules.size
    const data = qr.modules.data
    const margin = 4
    let d = ''
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (data[r * size + c]) {
          d += `M${c + margin},${r + margin}h1v1h-1z`
        }
      }
    }
    return { viewSize: size + margin * 2, pathData: d }
  }, [value])

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      className="h-32 w-32 rounded-lg border border-slate-200 bg-white shadow-xs"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Scannable QR code containing digital e-ticket details"
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      <path d={pathData} fill="#0f172a" />
    </svg>
  )
}

export default function DigitalTicketCard({ booking, onPrint, onBookingUpdated }) {
  const [emailInput, setEmailInput] = useState(booking?.passengerEmail || '')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailFeedback, setEmailFeedback] = useState(null)

  if (!booking) return null
  const qrPayload = [
    'BD TOURIST PLANNER - E-TICKET',
    `Status: ${booking.status}`,
    `PNR: ${booking.pnr}`,
    `Ticket ID: ${booking.ticketId}`,
    `Route: ${booking.from} -> ${booking.to}`,
    `Operator: ${booking.operator} (${booking.className})`,
    `Travel: ${fmtDate(booking.travelDate)} | ${booking.slotLabel}`,
    `Seats: ${booking.seats.join(', ')}`,
    `Passenger: ${booking.passengerName} (${booking.passengerPhone})`,
    `Paid: BDT ${booking.totalFare} via ${booking.paymentProviderName}`,
    `TXN: ${booking.tranId || booking.transactionId}`,
  ].join('\n')

  const whatsAppUrl = buildWhatsAppShareUrl(booking)

  const handleSendEmail = async (e) => {
    e.preventDefault()
    const cleanEmail = emailInput.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setEmailFeedback({ ok: false, text: 'Enter a valid Gmail/email address first.' })
      return
    }
    setSendingEmail(true)
    setEmailFeedback(null)
    try {
      const targetId = booking.tranId || booking.transactionId
      const { data } = await api.post(
        `/payments/sslcommerz/booking/${encodeURIComponent(targetId)}/resend-email`,
        { email: cleanEmail }
      )
      setEmailFeedback({ ok: true, text: data.message || `E-Ticket emailed to ${cleanEmail}!` })
      if (data.booking && onBookingUpdated) {
        onBookingUpdated(data.booking)
      }
    } catch (err) {
      setEmailFeedback({ ok: false, text: errMsg(err) })
    } finally {
      setSendingEmail(false)
    }
  }

  return (
    <div className="print-ticket-area overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-md">
      {/* Boarding pass banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 px-5 py-4 text-white">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-100">
            Bangladesh Tourist Planner · Digital E-Ticket (Sandbox)
          </p>
          <h3 className="mt-0.5 text-lg font-bold">
            {booking.from} → {booking.to}
          </h3>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wide backdrop-blur-sm">
            {booking.status} · {booking.paymentProviderName}
          </span>
          <p className="mt-1 font-mono text-xs text-emerald-100">PNR: {booking.pnr}</p>
        </div>
      </div>

      {/* Main ticket body + QR stub */}
      <div className="grid gap-0 md:grid-cols-[1fr_220px]">
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Passenger</p>
              <p className="font-semibold text-slate-900">{booking.passengerName}</p>
              <p className="text-xs text-slate-500">{booking.passengerPhone}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Travel Date &amp; Slot</p>
              <p className="font-semibold text-slate-900">{fmtDate(booking.travelDate)}</p>
              <p className="text-xs text-slate-500">{booking.slotLabel}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Operator &amp; Mode</p>
              <p className="font-semibold text-slate-900">{booking.operator}</p>
              <p className="text-xs text-slate-500">{booking.serviceName}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Cabin / Class</p>
              <p className="font-semibold text-slate-900">{booking.className}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Selected Seats</p>
              <div className="mt-0.5 flex flex-wrap gap-1">
                {booking.seats.map((s) => (
                  <span
                    key={s}
                    className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">Total Paid (Sandbox)</p>
              <p className="text-lg font-extrabold text-emerald-700">{fmtMoney(booking.totalFare)}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
            <span>
              <strong>Ticket ID:</strong> <span className="font-mono">{booking.ticketId}</span>
            </span>
            <span>
              <strong>TXN ID:</strong> <span className="font-mono">{booking.tranId || booking.transactionId}</span>
            </span>
            {booking.bankTranId && (
              <span>
                <strong>Bank TXN:</strong> <span className="font-mono">{booking.bankTranId}</span>
              </span>
            )}
            {booking.valId && (
              <span>
                <strong>SSL Val ID:</strong> <span className="font-mono">{booking.valId}</span>
              </span>
            )}
            {booking.nidLast4 && (
              <span>
                <strong>ID Ref:</strong> ••••{booking.nidLast4}
              </span>
            )}
          </div>

          {/* Gmail E-Ticket Dispatch Box (hidden when printing) */}
          <form
            onSubmit={handleSendEmail}
            className="no-print space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                📧 Send E-Ticket + QR Pass via Gmail
              </span>
              {booking.emailStatus === 'SENT' && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  ✓ Sent to {booking.emailRecipient || booking.passengerEmail}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                className="input flex-1 py-1.5 text-xs"
                placeholder="Enter Gmail / email address..."
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={sendingEmail}
                className="btn-primary whitespace-nowrap px-3 py-1.5 text-xs"
              >
                {sendingEmail ? 'Sending...' : booking.emailStatus === 'SENT' ? 'Resend Email' : 'Send Email'}
              </button>
            </div>
            {emailFeedback && (
              <p className={`text-[11px] font-medium ${emailFeedback.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {emailFeedback.text}
              </p>
            )}
          </form>
        </div>

        {/* Tear-off QR stub */}
        <div className="flex flex-col items-center justify-center border-t border-dashed border-slate-300 bg-slate-50/70 p-5 text-center md:border-l md:border-t-0">
          <QrSvg value={qrPayload} />
          <p className="mt-2 font-mono text-[11px] font-bold text-slate-700">{booking.pnr}</p>
          <p className="mt-0.5 text-[10px] text-slate-500">Scan with phone camera for details</p>
          <div className="no-print mt-3 flex w-full flex-col gap-2">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700"
            >
              💬 Send to WhatsApp
            </a>
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                className="btn-secondary w-full py-1.5 text-xs"
              >
                🖨️ Print / Save PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
