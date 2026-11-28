'use strict';

/**
 * Validation + email template for the "Request an Engineering Consultation" form.
 * Kept separate from the HTTP handler so it can be unit-tested without SMTP.
 */

const LIMITS = { name: 120, company: 160, phone: 40, email: 254, message: 5000 };
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const PHONE_RE = /^[0-9+()\-.\s]{6,40}$/;

function clean(value) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/\r\n?/g, '\n').trim();
}

function oneLine(value) {
  return clean(value).replace(/[\r\n\t]+/g, ' ');
}

/** Returns { data, errors }. `errors` is an object of field -> message. */
function validateInquiry(body) {
  const src = body && typeof body === 'object' ? body : {};
  const data = {
    name: oneLine(src.name),
    company: oneLine(src.company),
    phone: oneLine(src.phone),
    email: oneLine(src.email),
    message: clean(src.message),
  };
  const errors = {};

  if (!data.name) errors.name = 'Full Name is required.';
  if (!data.phone) errors.phone = 'Phone Number is required.';
  else if (!PHONE_RE.test(data.phone)) errors.phone = 'Please enter a valid phone number.';
  if (!data.email) errors.email = 'Email Address is required.';
  else if (!EMAIL_RE.test(data.email)) errors.email = 'Please enter a valid email address.';

  for (const [field, max] of Object.entries(LIMITS)) {
    if (data[field].length > max) errors[field] = `This field must be ${max} characters or fewer.`;
  }

  return { data, errors };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSubmittedAt(date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date) + ' IST';
}

const NOT_PROVIDED = 'Not provided';

function buildInquiryEmail(data, submittedAt = new Date()) {
  const when = formatSubmittedAt(submittedAt);
  const subject = `New Automation Enquiry – ${data.name}`;

  const v = (val) => (val ? escapeHtml(val) : `<span style="color:#94a3b8;font-style:italic;">${NOT_PROVIDED}</span>`);
  const row = (label, valueHtml) => `
              <tr>
                <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;width:38%;font-size:13px;font-weight:600;color:#475569;vertical-align:top;">${label}</td>
                <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;vertical-align:top;">${valueHtml}</td>
              </tr>`;

  const emailLink = `<a href="mailto:${escapeHtml(data.email)}" style="color:#2e3693;text-decoration:none;">${escapeHtml(data.email)}</a>`;
  const telHref = data.phone.replace(/[^0-9+]/g, '');
  const phoneLink = `<a href="tel:${escapeHtml(telHref)}" style="color:#2e3693;text-decoration:none;">${escapeHtml(data.phone)}</a>`;
  const messageHtml = data.message
    ? escapeHtml(data.message).replace(/\n/g, '<br>')
    : `<span style="color:#94a3b8;font-style:italic;">${NOT_PROVIDED}</span>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:#2e3693;padding:22px 28px;">
              <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#c7d2fe;font-weight:bold;">Absolute Motion Pvt. Ltd.</div>
              <div style="font-size:20px;color:#ffffff;font-weight:bold;margin-top:6px;">New Landing Page Enquiry Received.</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 8px;">
              <h2 style="margin:0 0 10px;font-size:15px;color:#2e3693;text-transform:uppercase;letter-spacing:1px;">Customer Details</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:separate;overflow:hidden;">${row('Full Name', v(data.name))}${data.company ? row('Company Name', v(data.company)) : ''}${row('Phone Number', phoneLink)}${row('Email Address', emailLink)}
              </table>
            </td>
          </tr>
${data.message ? `
          <tr>
            <td style="padding:20px 28px 8px;">
              <h2 style="margin:0 0 10px;font-size:15px;color:#2e3693;text-transform:uppercase;letter-spacing:1px;">Project Requirements / Machine Specifications</h2>
              <div style="border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;padding:14px;font-size:14px;line-height:1.6;color:#0f172a;white-space:normal;word-break:break-word;">${messageHtml}</div>
            </td>
          </tr>` : ''}
          <tr>
            <td style="padding:20px 28px 24px;">
              <h2 style="margin:0 0 10px;font-size:15px;color:#2e3693;text-transform:uppercase;letter-spacing:1px;">Submission Details</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:separate;overflow:hidden;">${row('Submission Date &amp; Time', escapeHtml(when))}${row('Inquiry Status', '<span style="display:inline-block;padding:2px 10px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:bold;font-size:12px;">New</span>')}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.5;">
              Reply directly to this email to respond to the customer at ${escapeHtml(data.email)}.<br>
              Sent automatically from the enquiry form on the Absolute Motion landing page.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    'New Landing Page Enquiry Received.',
    '',
    'Customer Details:',
    `- Full Name: ${data.name}`,
    ...(data.company ? [`- Company Name: ${data.company}`] : []),
    `- Phone Number: ${data.phone}`,
    `- Email Address: ${data.email}`,
    '',
    ...(data.message ? ['Project Requirements / Machine Specifications:', data.message, ''] : []),
    'Submission Details:',
    `- Submission Date & Time: ${when}`,
    '- Inquiry Status: New',
  ].join('\n');

  return { subject, html, text, submittedAt: when };
}

module.exports = { validateInquiry, buildInquiryEmail, escapeHtml };
