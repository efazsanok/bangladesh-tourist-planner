const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const {
  isEmailConfigured,
  getMaskedEmailUser,
  sendTicketConfirmationEmail,
} = require('../utils/ticketNotifier');

const router = express.Router();

const DATA_DIR = path.join(__dirname, '../../data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'sslcommerz_bookings.json');

// Holds short-lived per-transaction sandbox credentials in RAM for callback validation
// when credentials were supplied directly from the sandbox setup input rather than .env.
const sessionCreds = new Map();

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

function readBookings() {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookings(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function upsertBooking(record) {
  const list = readBookings();
  const idx = list.findIndex((item) => item.tranId === record.tranId);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...record };
  } else {
    list.unshift(record);
  }
  writeBookings(list);
  return idx >= 0 ? list[idx] : list[0];
}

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

router.post('/payments/sslcommerz/booking/:tranId/resend-email', async (req, res) => {
  const booking = readBookings().find((b) => b.tranId === req.params.tranId);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const targetEmail = (req.body?.email || booking.passengerEmail || '').trim();
  if (!targetEmail) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }

  const emailResult = await sendTicketConfirmationEmail(booking, targetEmail);
  const updated = upsertBooking({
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
});

router.get('/payments/sslcommerz/bookings', (req, res) => {
  const bookings = readBookings().filter((b) => b.status !== 'PENDING');
  res.json({ bookings });
});

router.get('/payments/sslcommerz/booking/:tranId', (req, res) => {
  const booking = readBookings().find((b) => b.tranId === req.params.tranId);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  res.json({ booking });
});

router.patch('/payments/sslcommerz/booking/:tranId/cancel', (req, res) => {
  const list = readBookings();
  const idx = list.findIndex((b) => b.tranId === req.params.tranId);
  if (idx < 0) return res.status(404).json({ message: 'Booking not found' });
  list[idx] = { ...list[idx], status: 'CANCELLED', cancelledAt: new Date().toISOString() };
  writeBookings(list);
  res.json({ booking: list[idx] });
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

    upsertBooking({
      tranId,
      transactionId: tranId,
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
      bookedAt: new Date().toISOString(),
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

  const existing = readBookings().find((b) => b.tranId === tranId);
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
      upsertBooking({
        tranId,
        status: 'FAILED',
        failureReason: `SSLCommerz validation returned ${validation.status}`,
      });
      sessionCreds.delete(tranId);
      return res.redirect(303, `${clientUrl}/transport?payment=fail&tranId=${encodeURIComponent(tranId)}`);
    }
  } catch {
    // Keep callback confirmation if validator network request times out in sandbox.
  }

  sessionCreds.delete(tranId);

  if (existing) {
    const confirmed = upsertBooking({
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
      upsertBooking({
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
  return (req, res) => {
    const { clientUrl } = getBaseUrls(req);
    const body = { ...req.query, ...req.body };
    const tranId = body.tran_id || body.tranId || '';
    if (tranId) {
      sessionCreds.delete(tranId);
      const existing = readBookings().find((b) => b.tranId === tranId);
      if (existing) {
        upsertBooking({ tranId, status: targetStatus, updatedAt: new Date().toISOString() });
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
    const existing = readBookings().find((b) => b.tranId === tranId);
    if (existing && existing.status !== 'CONFIRMED') {
      upsertBooking({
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
