const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const pool = require('../config/db');
const {
  isEmailConfigured,
  getMaskedEmailUser,
  sendTicketConfirmationEmail,
} = require('../utils/ticketNotifier');

const router = express.Router();

const DATA_DIR = path.join(__dirname, '../../data');
const LEGACY_BOOKINGS_FILE = path.join(DATA_DIR, 'sslcommerz_bookings.json');

// Holds short-lived per-transaction sandbox credentials in RAM for callback validation
// when credentials were supplied directly from the sandbox setup input rather than .env.
const sessionCreds = new Map();

let dbReadyPromise = null;

function ensureBookingsTable() {
  if (dbReadyPromise) return dbReadyPromise;
  dbReadyPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transport_bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tran_id VARCHAR(64) NOT NULL UNIQUE,
        pnr VARCHAR(24) NOT NULL,
        ticket_id VARCHAR(40) NOT NULL,
        trip_key VARCHAR(255) NULL,
        route_id VARCHAR(80) NULL,
        route_from VARCHAR(80) NOT NULL,
        route_to VARCHAR(80) NOT NULL,
        mode VARCHAR(24) NOT NULL,
        service_name VARCHAR(160) NOT NULL,
        operator_name VARCHAR(120) NOT NULL,
        class_name VARCHAR(120) NOT NULL,
        travel_date VARCHAR(20) NOT NULL,
        slot_id VARCHAR(40) NOT NULL,
        slot_label VARCHAR(120) NOT NULL,
        seats_json TEXT NOT NULL,
        unit_fare INT NOT NULL DEFAULT 0,
        total_fare INT NOT NULL DEFAULT 0,
        passenger_name VARCHAR(120) NOT NULL,
        passenger_phone VARCHAR(32) NOT NULL,
        passenger_email VARCHAR(160) NULL,
        nid_last4 VARCHAR(8) NULL,
        payment_provider VARCHAR(40) NOT NULL DEFAULT 'sslcommerz',
        payment_provider_name VARCHAR(120) NOT NULL DEFAULT 'SSLCommerz Sandbox',
        session_key VARCHAR(120) NULL,
        val_id VARCHAR(120) NULL,
        bank_tran_id VARCHAR(120) NULL,
        validation_status VARCHAR(40) NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
        email_status VARCHAR(24) NULL,
        email_recipient VARCHAR(160) NULL,
        email_sent_at VARCHAR(40) NULL,
        email_message VARCHAR(255) NULL,
        booked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        confirmed_at VARCHAR(40) NULL,
        cancelled_at VARCHAR(40) NULL,
        INDEX idx_tb_status (status, booked_at)
      )
    `);

    // Migrate any existing local JSON sandbox bookings into MySQL once so nothing is lost.
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM transport_bookings');
    if (cnt === 0 && fs.existsSync(LEGACY_BOOKINGS_FILE)) {
      try {
        const legacy = JSON.parse(fs.readFileSync(LEGACY_BOOKINGS_FILE, 'utf8'));
        if (Array.isArray(legacy)) {
          for (const item of legacy) {
            if (item?.tranId) {
              await upsertBooking(item);
            }
          }
        }
      } catch {
        // Ignore malformed legacy file.
      }
    }
  })().catch((err) => {
    dbReadyPromise = null;
    throw err;
  });
  return dbReadyPromise;
}

function rowToBooking(row) {
  if (!row) return null;
  let seats = [];
  try {
    seats = JSON.parse(row.seats_json || '[]');
  } catch {
    seats = [];
  }
  return {
    tranId: row.tran_id,
    transactionId: row.tran_id,
    pnr: row.pnr,
    ticketId: row.ticket_id,
    tripKey: row.trip_key || '',
    routeId: row.route_id || '',
    from: row.route_from,
    to: row.route_to,
    mode: row.mode,
    serviceName: row.service_name,
    operator: row.operator_name,
    className: row.class_name,
    travelDate: row.travel_date,
    slotId: row.slot_id,
    slotLabel: row.slot_label,
    seats,
    unitFare: Number(row.unit_fare || 0),
    totalFare: Number(row.total_fare || 0),
    passengerName: row.passenger_name,
    passengerPhone: row.passenger_phone,
    passengerEmail: row.passenger_email || '',
    nidLast4: row.nid_last4 || '',
    paymentProvider: row.payment_provider,
    paymentProviderName: row.payment_provider_name,
    sessionKey: row.session_key || '',
    valId: row.val_id || '',
    bankTranId: row.bank_tran_id || '',
    validationStatus: row.validation_status || '',
    status: row.status,
    emailStatus: row.email_status || '',
    emailRecipient: row.email_recipient || '',
    emailSentAt: row.email_sent_at || '',
    emailMessage: row.email_message || '',
    bookedAt: row.booked_at,
    confirmedAt: row.confirmed_at || '',
    cancelledAt: row.cancelled_at || '',
  };
}

async function getBookingByTranId(tranId) {
  await ensureBookingsTable();
  const [rows] = await pool.query('SELECT * FROM transport_bookings WHERE tran_id = ? LIMIT 1', [tranId]);
  return rowToBooking(rows[0]);
}

async function listNonPendingBookings() {
  await ensureBookingsTable();
  const [rows] = await pool.query(
    "SELECT * FROM transport_bookings WHERE status <> 'PENDING' ORDER BY id DESC"
  );
  return rows.map(rowToBooking);
}

async function upsertBooking(record) {
  await ensureBookingsTable();
  const existing = await getBookingByTranId(record.tranId);
  const merged = { ...(existing || {}), ...record };
  const seatsJson = JSON.stringify(Array.isArray(merged.seats) ? merged.seats : []);

  await pool.query(
    `INSERT INTO transport_bookings (
      tran_id, pnr, ticket_id, trip_key, route_id, route_from, route_to,
      mode, service_name, operator_name, class_name, travel_date, slot_id, slot_label,
      seats_json, unit_fare, total_fare, passenger_name, passenger_phone, passenger_email,
      nid_last4, payment_provider, payment_provider_name, session_key, val_id, bank_tran_id,
      validation_status, status, email_status, email_recipient, email_sent_at, email_message,
      confirmed_at, cancelled_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      passenger_email = VALUES(passenger_email),
      payment_provider = VALUES(payment_provider),
      payment_provider_name = VALUES(payment_provider_name),
      val_id = VALUES(val_id),
      bank_tran_id = VALUES(bank_tran_id),
      validation_status = VALUES(validation_status),
      status = VALUES(status),
      email_status = VALUES(email_status),
      email_recipient = VALUES(email_recipient),
      email_sent_at = VALUES(email_sent_at),
      email_message = VALUES(email_message),
      confirmed_at = VALUES(confirmed_at),
      cancelled_at = VALUES(cancelled_at)`,
    [
      merged.tranId,
      merged.pnr || '',
      merged.ticketId || '',
      merged.tripKey || '',
      merged.routeId || '',
      merged.from || '',
      merged.to || '',
      merged.mode || 'bus',
      merged.serviceName || '',
      merged.operator || '',
      merged.className || '',
      merged.travelDate || '',
      merged.slotId || '',
      merged.slotLabel || '',
      seatsJson,
      Number(merged.unitFare || 0),
      Number(merged.totalFare || 0),
      merged.passengerName || '',
      merged.passengerPhone || '',
      merged.passengerEmail || '',
      merged.nidLast4 || '',
      merged.paymentProvider || 'sslcommerz',
      merged.paymentProviderName || 'SSLCommerz Sandbox',
      merged.sessionKey || '',
      merged.valId || '',
      merged.bankTranId || '',
      merged.validationStatus || '',
      merged.status || 'PENDING',
      merged.emailStatus || '',
      merged.emailRecipient || '',
      merged.emailSentAt || '',
      merged.emailMessage || '',
      merged.confirmedAt || '',
      merged.cancelledAt || '',
    ]
  );

  return getBookingByTranId(merged.tranId);
}

const getBaseUrls = (req) => {
  const isLive = process.env.SSLCZ_IS_LIVE === 'true';
  const sslBase = isLive
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';

  const inferredServer = `${req.protocol}://${req.get('host')}`;
  const serverUrl = (process.env.SERVER_URL || inferredServer).replace(/\/$/, '');
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  return { isLive, sslBase, serverUrl, clientUrl };
};

const getEnvCreds = () => ({
  storeId: (process.env.SSLCZ_STORE_ID || '').trim(),
  storePasswd: (process.env.SSLCZ_STORE_PASSWD || '').trim(),
});

function makeCodes() {
  const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return {
    tranId: `BTP-${Date.now()}-${hex.slice(0, 4)}`,
    pnr: `BD${hex.slice(0, 6)}`,
    ticketId: `TKT-${new Date().getFullYear()}-${hex.slice(0, 6)}`,
  };
}

async function validateSslCommerzTransaction({ sslBase, valId, storeId, storePasswd }) {
  if (!valId || !storeId || !storePasswd) return null;
  const query = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePasswd,
    v: '1',
    format: 'json',
  });
  const res = await fetch(`${sslBase}/validator/api/validationserverAPI.php?${query.toString()}`);
  if (!res.ok) return null;
  return res.json();
}

router.get('/payments/sslcommerz/status', (req, res) => {
  const { storeId, storePasswd } = getEnvCreds();
  const isLive = process.env.SSLCZ_IS_LIVE === 'true';
  const configured = Boolean(storeId && storePasswd);
  const masked = storeId
    ? `${storeId.slice(0, 4)}•••${storeId.slice(-2)}`
    : '';
  res.json({
    configured,
    mode: isLive ? 'live' : 'sandbox',
    storeIdMasked: masked,
    emailConfigured: isEmailConfigured(),
    emailUserMasked: getMaskedEmailUser(),
  });
});

router.get('/payments/sslcommerz/bookings', async (req, res, next) => {
  try {
    const bookings = await listNonPendingBookings();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/payments/sslcommerz/booking/:tranId', async (req, res, next) => {
  try {
    const booking = await getBookingByTranId(req.params.tranId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.patch('/payments/sslcommerz/booking/:tranId/cancel', async (req, res, next) => {
  try {
    const existing = await getBookingByTranId(req.params.tranId);
    if (!existing) return res.status(404).json({ message: 'Booking not found' });
    const booking = await upsertBooking({
      tranId: existing.tranId,
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    });
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.post('/payments/sslcommerz/booking/:tranId/resend-email', async (req, res, next) => {
  try {
    const booking = await getBookingByTranId(req.params.tranId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const targetEmail = (req.body?.email || booking.passengerEmail || '').trim();
    if (!targetEmail) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const emailResult = await sendTicketConfirmationEmail(booking, targetEmail);
    const updated = await upsertBooking({
      tranId: booking.tranId,
      passengerEmail: targetEmail,
      emailStatus: emailResult.status,
      emailRecipient: emailResult.recipient,
      emailSentAt: emailResult.sentAt || booking.emailSentAt || '',
      emailMessage: emailResult.message,
    });

    if (emailResult.status !== 'SENT') {
      return res.status(400).json({ message: emailResult.message, booking: updated, emailResult });
    }
    return res.json({ message: emailResult.message, booking: updated, emailResult });
  } catch (err) {
    return next(err);
  }
});

router.post('/payments/sslcommerz/init', async (req, res, next) => {
  try {
    const {
      tripKey,
      routeId,
      from,
      to,
      mode,
      serviceName,
      operator,
      className,
      travelDate,
      slotId,
      slotLabel,
      seats,
      unitFare,
      totalFare,
      passengerName,
      passengerPhone,
      passengerEmail,
      nidLast4,
      storeId: bodyStoreId,
      storePassword: bodyStorePassword,
    } = req.body || {};

    if (!from || !to || !Array.isArray(seats) || seats.length === 0 || !Number(totalFare)) {
      return res.status(400).json({ message: 'Missing route, seats, or fare information.' });
    }
    if (!passengerName || !passengerPhone) {
      return res.status(400).json({ message: 'Passenger name and mobile number are required.' });
    }

    const envCreds = getEnvCreds();
    const { isLive, sslBase, serverUrl } = getBaseUrls(req);
    const storeId = envCreds.storeId || (isLive ? '' : String(bodyStoreId || '').trim());
    const storePasswd = envCreds.storePasswd || (isLive ? '' : String(bodyStorePassword || '').trim());

    if (!storeId || !storePasswd) {
      return res.status(400).json({
        code: 'MISSING_CREDENTIALS',
        message: 'SSLCommerz Sandbox Store ID and Store Password are not configured yet.',
      });
    }

    const { tranId, pnr, ticketId } = makeCodes();
    const amount = Number(totalFare).toFixed(2);

    const payload = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePasswd,
      total_amount: amount,
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${serverUrl}/api/payments/sslcommerz/success`,
      fail_url: `${serverUrl}/api/payments/sslcommerz/fail`,
      cancel_url: `${serverUrl}/api/payments/sslcommerz/cancel`,
      ipn_url: `${serverUrl}/api/payments/sslcommerz/ipn`,
      shipping_method: 'NO',
      num_of_item: String(seats.length),
      product_name: `${from} to ${to} (${serviceName || mode})`,
      product_category: 'Transport Ticket',
      product_profile: 'non-physical-goods',
      cus_name: String(passengerName).trim(),
      cus_email: String(passengerEmail || 'traveler@bdplanner.local').trim(),
      cus_add1: String(from),
      cus_city: String(from),
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: String(passengerPhone).trim(),
      value_a: pnr,
      value_b: ticketId,
      value_c: seats.join(','),
    });

    const sslRes = await fetch(`${sslBase}/gwprocess/v4/api.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: payload.toString(),
    });

    const sslData = await sslRes.json();
    if (!sslRes.ok || sslData?.status !== 'SUCCESS' || !sslData?.GatewayPageURL) {
      return res.status(502).json({
        code: 'SSLCOMMERZ_INIT_FAILED',
        message: sslData?.failedreason || 'SSLCommerz rejected the sandbox session. Verify your Store ID & Password.',
      });
    }

    if (!envCreds.storeId) {
      sessionCreds.set(tranId, { storeId, storePasswd });
    }

    await upsertBooking({
      tranId,
      pnr,
      ticketId,
      tripKey,
      routeId,
      from,
      to,
      mode,
      serviceName,
      operator,
      className,
      travelDate,
      slotId,
      slotLabel,
      seats: [...seats].sort(),
      unitFare: Number(unitFare || 0),
      totalFare: Number(totalFare),
      passengerName: String(passengerName).trim(),
      passengerPhone: String(passengerPhone).trim(),
      passengerEmail: String(passengerEmail || '').trim(),
      nidLast4: String(nidLast4 || '').trim(),
      paymentProvider: 'sslcommerz',
      paymentProviderName: 'SSLCommerz Sandbox',
      sessionKey: sslData.sessionkey || '',
      status: 'PENDING',
    });

    return res.json({
      gatewayUrl: sslData.GatewayPageURL,
      sessionkey: sslData.sessionkey,
      tranId,
      pnr,
      ticketId,
    });
  } catch (err) {
    return next(err);
  }
});

async function handleSuccessCallback(req, res) {
  const { sslBase, clientUrl } = getBaseUrls(req);
  const body = { ...req.query, ...req.body };
  const tranId = body.tran_id || body.tranId || '';
  const valId = body.val_id || '';
  const cardType = body.card_type || body.card_issuer || 'SSLCommerz Sandbox';
  const bankTranId = body.bank_tran_id || '';

  if (!tranId) {
    return res.redirect(303, `${clientUrl}/transport?payment=fail&reason=missing_tran_id`);
  }

  const existing = await getBookingByTranId(tranId);
  const envCreds = getEnvCreds();
  const tempCreds = sessionCreds.get(tranId);
  const storeId = envCreds.storeId || tempCreds?.storeId || '';
  const storePasswd = envCreds.storePasswd || tempCreds?.storePasswd || '';

  let validationStatus = 'CALLBACK_CONFIRMED';
  let verifiedCardType = cardType;
  let verifiedBankTranId = bankTranId;

  try {
    const validation = await validateSslCommerzTransaction({
      sslBase,
      valId,
      storeId,
      storePasswd,
    });
    if (validation && (validation.status === 'VALID' || validation.status === 'VALIDATED')) {
      validationStatus = validation.status;
      verifiedCardType = validation.card_type || validation.card_issuer || verifiedCardType;
      verifiedBankTranId = validation.bank_tran_id || verifiedBankTranId;
    } else if (validation && validation.status && validation.status !== 'VALID' && validation.status !== 'VALIDATED') {
      await upsertBooking({
        tranId,
        status: 'FAILED',
      });
      sessionCreds.delete(tranId);
      return res.redirect(303, `${clientUrl}/transport?payment=fail&tranId=${encodeURIComponent(tranId)}`);
    }
  } catch {
    // Keep callback confirmation if validator network request times out in sandbox.
  }

  sessionCreds.delete(tranId);

  if (existing) {
    const confirmed = await upsertBooking({
      tranId,
      status: 'CONFIRMED',
      valId,
      bankTranId: verifiedBankTranId,
      validationStatus,
      paymentProvider: 'sslcommerz',
      paymentProviderName: `SSLCommerz (${verifiedCardType})`,
      confirmedAt: new Date().toISOString(),
    });

    if (confirmed.passengerEmail && confirmed.emailStatus !== 'SENT') {
      const emailResult = await sendTicketConfirmationEmail(confirmed);
      await upsertBooking({
        tranId,
        emailStatus: emailResult.status,
        emailRecipient: emailResult.recipient,
        emailSentAt: emailResult.sentAt || '',
        emailMessage: emailResult.message,
      });
    }
  }

  return res.redirect(303, `${clientUrl}/transport?payment=success&tranId=${encodeURIComponent(tranId)}`);
}

function handleAbortCallback(targetStatus, queryParam) {
  return async (req, res) => {
    const { clientUrl } = getBaseUrls(req);
    const body = { ...req.query, ...req.body };
    const tranId = body.tran_id || body.tranId || '';
    if (tranId) {
      sessionCreds.delete(tranId);
      const existing = await getBookingByTranId(tranId);
      if (existing) {
        await upsertBooking({ tranId, status: targetStatus });
      }
    }
    const suffix = tranId ? `&tranId=${encodeURIComponent(tranId)}` : '';
    return res.redirect(303, `${clientUrl}/transport?payment=${queryParam}${suffix}`);
  };
}

router.post('/payments/sslcommerz/success', handleSuccessCallback);
router.get('/payments/sslcommerz/success', handleSuccessCallback);
router.post('/payments/sslcommerz/fail', handleAbortCallback('FAILED', 'fail'));
router.get('/payments/sslcommerz/fail', handleAbortCallback('FAILED', 'fail'));
router.post('/payments/sslcommerz/cancel', handleAbortCallback('CANCELLED', 'cancel'));
router.get('/payments/sslcommerz/cancel', handleAbortCallback('CANCELLED', 'cancel'));

router.post('/payments/sslcommerz/ipn', async (req, res) => {
  const body = req.body || {};
  const tranId = body.tran_id || '';
  if (tranId && body.status === 'VALID') {
    const existing = await getBookingByTranId(tranId);
    if (existing && existing.status !== 'CONFIRMED') {
      await upsertBooking({
        tranId,
        status: 'CONFIRMED',
        valId: body.val_id || existing.valId || '',
        bankTranId: body.bank_tran_id || existing.bankTranId || '',
        paymentProviderName: body.card_type ? `SSLCommerz (${body.card_type})` : existing.paymentProviderName,
        confirmedAt: new Date().toISOString(),
      });
    }
  }
  res.json({ received: true });
});

module.exports = router;
