export const BOOKINGS_STORAGE_KEY = 'bd_planner_transport_bookings_v1'

export const MODE_SLOTS = {
  train: [
    { id: 'morning', label: '07:15 AM · Morning Express' },
    { id: 'afternoon', label: '02:30 PM · Intercity Day' },
    { id: 'night', label: '10:45 PM · Night Mail / Berth' },
  ],
  bus: [
    { id: 'morning', label: '07:30 AM · Morning Coach' },
    { id: 'afternoon', label: '01:45 PM · Afternoon Coach' },
    { id: 'night', label: '10:30 PM · Overnight Express' },
  ],
  launch: [
    { id: 'morning', label: '09:30 AM · Day Cruise' },
    { id: 'evening', label: '06:30 PM · Evening Cabin Vessel' },
    { id: 'night', label: '08:30 PM · Overnight River Launch' },
  ],
  air: [
    { id: 'morning', label: '08:20 AM · Morning Flight' },
    { id: 'afternoon', label: '01:10 PM · Midday Flight' },
    { id: 'evening', label: '06:40 PM · Evening Flight' },
  ],
}

export const PAYMENT_PROVIDERS = [
  {
    id: 'bkash',
    name: 'bKash',
    badge: 'Mobile Banking Sandbox',
    accent: 'border-pink-500 bg-pink-50 text-pink-800',
    btnClass: 'bg-pink-600 hover:bg-pink-700 text-white',
    placeholder: '017XXXXXXXX',
    hint: 'Demo Account: 01711-000000 · OTP: 123456 · PIN: 1234',
  },
  {
    id: 'nagad',
    name: 'Nagad',
    badge: 'Mobile Banking Sandbox',
    accent: 'border-orange-500 bg-orange-50 text-orange-800',
    btnClass: 'bg-orange-600 hover:bg-orange-700 text-white',
    placeholder: '018XXXXXXXX',
    hint: 'Demo Account: 01811-000000 · OTP: 123456 · PIN: 1234',
  },
  {
    id: 'card',
    name: 'Visa / Mastercard',
    badge: 'Card Payment Sandbox',
    accent: 'border-indigo-500 bg-indigo-50 text-indigo-800',
    btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    placeholder: '4111 •••• •••• 1111',
    hint: 'Test Card: 4111 1111 1111 1111 · CVV: 123 · OTP: 123456',
  },
]

const SEAT_LAYOUT_CONFIG = {
  air: { leftCols: ['A', 'B', 'C'], rightCols: ['D', 'E', 'F'], rows: 5, frontLabel: 'Cockpit & Cabin Front' },
  train: { leftCols: ['A', 'B'], rightCols: ['C', 'D'], rows: 6, frontLabel: 'Coach KA · Front Engine Side' },
  launch: { leftCols: ['A', 'B'], rightCols: ['C', 'D'], rows: 6, frontLabel: 'Bridge & Upper Deck Bow' },
  bus: { leftCols: ['A', 'B'], rightCols: ['C', 'D'], rows: 7, frontLabel: 'Driver & Front Windshield' },
}

export function getSeatLayout(mode) {
  const cfg = SEAT_LAYOUT_CONFIG[mode] || SEAT_LAYOUT_CONFIG.bus
  const rows = Array.from({ length: cfg.rows }, (_, idx) => {
    const rowNum = idx + 1
    return {
      rowNum,
      left: cfg.leftCols.map((col) => `${rowNum}${col}`),
      right: cfg.rightCols.map((col) => `${rowNum}${col}`),
    }
  })
  return { ...cfg, rows }
}

export function computeUnitFare(cls) {
  if (!cls) return 0
  return Math.round((Number(cls.fareMin || 0) + Number(cls.fareMax || cls.fareMin || 0)) / 2)
}

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Generates deterministic demo pre-booked seats per trip key and merges any seats
 * the user already booked locally so confirmed seats stay reserved across modal opens.
 */
export function getOccupiedSeats(tripKey, mode, bookings = []) {
  const layout = getSeatLayout(mode)
  const allSeats = layout.rows.flatMap((r) => [...r.left, ...r.right])
  const seed = hashString(tripKey)
  const preBooked = new Set()

  // Seed roughly ~22% of seats deterministically to make the cabin map look realistic.
  allSeats.forEach((seatId, idx) => {
    if ((seed + idx * 17) % 9 === 0) preBooked.add(seatId)
  })

  bookings
    .filter((b) => b.tripKey === tripKey && b.status === 'CONFIRMED')
    .forEach((b) => b.seats.forEach((s) => preBooked.add(s)))

  return preBooked
}

export function loadBookings() {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveBookings(bookings) {
  try {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings))
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function createBookingCodes(seedText) {
  const hash = hashString(`${seedText}-${Date.now()}`).toString(36).toUpperCase().padStart(6, 'X').slice(0, 6)
  const rand = Math.floor(1000 + Math.random() * 9000)
  return {
    pnr: `BD${hash}`,
    ticketId: `TKT-${new Date().getFullYear()}-${rand}${hash.slice(0, 2)}`,
    transactionId: `SBX${Date.now().toString().slice(-7)}${rand}`,
  }
}

/**
 * Evaluates destination weather against transport mode & travel date so users get
 * actionable safety & mode recommendations directly inside the booking workflow.
 */
export function evaluateWeatherAdvisory(weatherData, mode, travelDate) {
  if (!weatherData) return null
  const dayMatch = weatherData.daily?.find((d) => d.date === travelDate)
  const temp = dayMatch ? Math.round(dayMatch.tempMax) : Math.round(weatherData.current?.temperature ?? 0)
  const rainChance = dayMatch ? Number(dayMatch.rainChance ?? 0) : (weatherData.current?.rainfall > 0 ? 70 : 15)
  const wind = Math.round(dayMatch ? (dayMatch.wind ?? 0) : (weatherData.current?.wind ?? 0))
  const icon = dayMatch?.icon || weatherData.current?.icon || '🌤️'
  const summaryLabel = dayMatch ? `Forecast for ${travelDate}` : 'Live destination weather'

  if (mode === 'launch' && (rainChance >= 55 || wind >= 24)) {
    return {
      tone: 'bad',
      icon,
      headline: `${summaryLabel}: ${temp}°C · ${rainChance}% rain · ${wind} km/h wind`,
      message: 'Choppy river/sea conditions possible. Prefer daytime trips, verify BIWTA signal before boarding, or switch to Bus/Flight.',
    }
  }
  if ((mode === 'bus' || mode === 'air') && rainChance >= 65) {
    return {
      tone: 'warn',
      icon,
      headline: `${summaryLabel}: ${temp}°C · ${rainChance}% rain · ${wind} km/h wind`,
      message:
        mode === 'bus'
          ? 'Wet highway conditions expected; keep extra buffer time or consider Intercity Train where available.'
          : 'Heavy rain may delay regional ATR flights; confirm flight status 2 hours before departure.',
    }
  }
  return {
    tone: 'good',
    icon,
    headline: `${summaryLabel}: ${temp}°C · ${rainChance}% rain · ${wind} km/h wind`,
    message: 'Favorable travel weather detected for this destination. Good conditions for your selected route.',
  }
}

/**
 * Formats a Bangladesh local mobile number (e.g. 017XXXXXXXX) into international WhatsApp format (88017XXXXXXXX).
 */
export function formatBdWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('880') && digits.length >= 13) return digits
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`
  return digits
}

export function buildWhatsAppShareUrl(booking) {
  if (!booking) return '#'
  const seats = Array.isArray(booking.seats) ? booking.seats.join(', ') : ''
  const text = [
    '*BD Tourist Planner — Digital E-Ticket*',
    `Status: ${booking.status}`,
    `PNR: *${booking.pnr}*`,
    `Ticket ID: ${booking.ticketId}`,
    `Route: ${booking.from} → ${booking.to}`,
    `Operator: ${booking.operator} (${booking.className})`,
    `Date & Slot: ${booking.travelDate} · ${booking.slotLabel}`,
    `Seats: ${seats}`,
    `Passenger: ${booking.passengerName} (${booking.passengerPhone})`,
    `Paid: BDT ${booking.totalFare} via ${booking.paymentProviderName}`,
    `TXN: ${booking.tranId || booking.transactionId || ''}`,
  ].join('\n')

  const waPhone = formatBdWhatsAppPhone(booking.passengerPhone)
  const target = waPhone ? `https://wa.me/${waPhone}` : 'https://wa.me/'
  return `${target}?text=${encodeURIComponent(text)}`
}
