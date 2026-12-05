const nodemailer = require('nodemailer');
const QRCode = require('qrcode');

function getGmailCredentials() {
  const user = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
  const rawPass = (process.env.GMAIL_APP_PASS || process.env.SMTP_PASS || '').trim();
  // Gmail App Passwords are often copied with spaces (e.g. "abcd efgh ijkl mnop")
  const pass = rawPass.replace(/\s+/g, '');
  return { user, pass };
}

function isEmailConfigured() {
  const { user, pass } = getGmailCredentials();
  return Boolean(user && pass);
}

function getMaskedEmailUser() {
  const { user } = getGmailCredentials();
  if (!user || !user.includes('@')) return '';
  const [name, domain] = user.split('@');
  const prefix = name.slice(0, 3);
  return `${prefix}•••@${domain}`;
}

function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildQrPayload(booking) {
  const seats = Array.isArray(booking.seats) ? booking.seats.join(', ') : '';
  return [
    'BD TOURIST PLANNER - E-TICKET',
    `Status: ${booking.status}`,
    `PNR: ${booking.pnr}`,
    `Ticket ID: ${booking.ticketId}`,
    `Route: ${booking.from} -> ${booking.to}`,
    `Operator: ${booking.operator} (${booking.className})`,
    `Travel: ${formatReadableDate(booking.travelDate)} | ${booking.slotLabel}`,
    `Seats: ${seats}`,
    `Passenger: ${booking.passengerName} (${booking.passengerPhone})`,
    `Paid: BDT ${booking.totalFare} via ${booking.paymentProviderName}`,
    `TXN: ${booking.tranId || booking.transactionId || ''}`,
  ].join('\n');
}

function buildTicketHtmlEmail(booking) {
  const seats = Array.isArray(booking.seats) ? booking.seats.join(', ') : '';
  const dateDisplay = formatReadableDate(booking.travelDate);

  return `
  <div style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
      <div style="background:linear-gradient(135deg,#047857,#0f766e,#0369a1);padding:22px 24px;color:#ffffff;">
        <p style="margin:0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#a7f3d0;font-weight:700;">
          Bangladesh Tourist Planner · Digital E-Ticket
        </p>
        <h1 style="margin:6px 0 4px 0;font-size:22px;font-weight:800;">
          ${escHtml(booking.from)} &rarr; ${escHtml(booking.to)}
        </h1>
        <p style="margin:0;font-size:13px;color:#e0f2fe;">
          Status: <strong>${escHtml(booking.status)}</strong> &middot; PNR: <strong style="font-family:monospace;">${escHtml(booking.pnr)}</strong>
        </p>
      </div>

      <div style="padding:22px 24px;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr>
            <td style="padding:8px 0;color:#64748b;width:38%;">Passenger</td>
            <td style="padding:8px 0;font-weight:700;color:#0f172a;">${escHtml(booking.passengerName)} (${escHtml(booking.passengerPhone)})</td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Operator &amp; Service</td>
            <td style="padding:8px 0;font-weight:600;">${escHtml(booking.operator)} &middot; ${escHtml(booking.serviceName)}</td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Cabin / Class</td>
            <td style="padding:8px 0;font-weight:600;">${escHtml(booking.className)}</td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Travel Date &amp; Slot</td>
            <td style="padding:8px 0;font-weight:600;">${escHtml(dateDisplay)} &middot; ${escHtml(booking.slotLabel)}</td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Selected Seats</td>
            <td style="padding:8px 0;font-weight:800;color:#047857;font-family:monospace;">${escHtml(seats)}</td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Amount Paid</td>
            <td style="padding:8px 0;font-weight:800;color:#047857;font-size:15px;">BDT ${escHtml(booking.totalFare)} <span style="font-weight:500;color:#475569;font-size:12px;">(${escHtml(booking.paymentProviderName)})</span></td>
          </tr>
          <tr style="border-top:1px solid #e2e8f0;">
            <td style="padding:8px 0;color:#64748b;">Ticket ID / TXN</td>
            <td style="padding:8px 0;font-family:monospace;font-size:12px;">${escHtml(booking.ticketId)} / ${escHtml(booking.tranId || booking.transactionId)}</td>
          </tr>
        </table>

        <div style="margin-top:20px;padding:16px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;text-align:center;">
          <img src="cid:ticketqr" alt="Ticket Verification QR Code" width="160" height="160" style="display:block;margin:0 auto;border-radius:8px;border:1px solid #e2e8f0;background:#ffffff;" />
          <p style="margin:10px 0 2px 0;font-family:monospace;font-size:13px;font-weight:700;color:#0f172a;">PNR: ${escHtml(booking.pnr)}</p>
          <p style="margin:0;font-size:11px;color:#64748b;">Scan this QR code with any phone camera to view full E-Ticket details.</p>
        </div>
      </div>

      <div style="background:#f8fafc;padding:12px 24px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;">
        Weather &amp; Budget-Smart Bangladesh Tourist Planner &middot; Safe Travels!
      </div>
    </div>
  </div>`;
}

async function sendTicketConfirmationEmail(booking, overrideEmail = '') {
  const recipient = (overrideEmail || booking.passengerEmail || '').trim();
  if (!recipient) {
    return { status: 'SKIPPED', message: 'No passenger email address provided.', recipient: '' };
  }

  const { user, pass } = getGmailCredentials();
  if (!user || !pass) {
    return {
      status: 'SKIPPED',
      message: 'Gmail credentials (GMAIL_USER & GMAIL_APP_PASS) are not configured in server/.env.',
      recipient,
    };
  }

  try {
    const qrPayload = buildQrPayload(booking);
    const qrPngBuffer = await QRCode.toBuffer(qrPayload, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
    });

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from: `"BD Tourist Planner" <${user}>`,
      to: recipient,
      subject: `Confirmed E-Ticket (${booking.pnr}): ${booking.from} → ${booking.to}`,
      text: `${qrPayload}\n\nThank you for booking with Bangladesh Tourist Planner.`,
      html: buildTicketHtmlEmail(booking),
      attachments: [
        {
          filename: `e-ticket-${booking.pnr}.png`,
          content: qrPngBuffer,
          cid: 'ticketqr',
        },
      ],
    });

    return {
      status: 'SENT',
      recipient,
      messageId: info.messageId,
      sentAt: new Date().toISOString(),
      message: `Digital E-Ticket sent to ${recipient}`,
    };
  } catch (err) {
    return {
      status: 'FAILED',
      recipient,
      message: err?.message || 'Failed to send Gmail confirmation.',
    };
  }
}

module.exports = {
  isEmailConfigured,
  getMaskedEmailUser,
  sendTicketConfirmationEmail,
};
