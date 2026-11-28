'use strict';

/**
 * POST /api/send-inquiry
 * Serverless function (Vercel Node.js runtime) that emails every
 * "Request an Engineering Consultation" submission via SMTP.
 *
 * Delivery modes (chosen automatically on the server, never in the browser):
 *   1. SMTP (preferred, when SMTP_HOST/SMTP_USER/SMTP_PASS are set):
 *        SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS – SMTP login
 *        MAIL_FROM – verified company sender, e.g. "Absolute Motion Website <noreply@absolutemotion.in>"
 *   2. Zero-config relay (default when SMTP is not configured): the server posts the
 *      inquiry to FormSubmit.co, which emails it to the recipient. No password needed;
 *      the recipient clicks a one-time activation link FormSubmit sends on first use.
 *        FORMSUBMIT_ENDPOINT – optional; the random alias FormSubmit gives after activation
 *   MAIL_TO – notification recipient (defaults to adsilva@absolutemotion.in)
 */

const nodemailer = require('nodemailer');
const { validateInquiry, buildInquiryEmail } = require('../lib/inquiry-email');

const DEFAULT_RECIPIENT = 'adsilva@absolutemotion.in';

let cachedTransporter = null;

function smtpConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
}

/** Server-side relay through FormSubmit.co (no credentials required). */
async function sendViaFormSubmit(to, data, email, siteOrigin) {
  const endpoint = process.env.FORMSUBMIT_ENDPOINT || `https://formsubmit.co/ajax/${encodeURIComponent(to)}`;
  const payload = {
    'Full Name': data.name,
    'Company Name': data.company || 'Not provided',
    'Phone Number': data.phone,
    'Email Address': data.email,
    'Project Requirements / Machine Specifications': data.message || 'Not provided',
    'Submission Date & Time': email.submittedAt,
    'Inquiry Status': 'New',
    email: data.email,
    _replyto: data.email,
    _subject: email.subject,
    _template: 'table',
    _captcha: 'false',
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: siteOrigin,
        Referer: siteOrigin + '/',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text();
    let result = {};
    try { result = JSON.parse(text); } catch (e) { /* non-JSON */ }
    const ok = res.ok && (result.success === true || result.success === 'true');
    if (!ok) {
      throw new Error(`FormSubmit ${res.status}: ${result.message || text.slice(0, 200)}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

function getSiteOrigin(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'absolutemotion.in';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('SMTP is not configured: set SMTP_HOST, SMTP_USER and SMTP_PASS.');
  }
  const port = Number(SMTP_PORT) || 587;
  const secure = SMTP_SECURE ? SMTP_SECURE === 'true' : port === 465;
  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return cachedTransporter;
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    if (typeof req.body === 'string') return JSON.parse(req.body);
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
    return req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 100 * 1024) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    return send(res, 400, { ok: false, error: 'Invalid request body.' });
  }

  // Honeypot: real visitors never fill the hidden "_honey" field.
  if (body && body._honey) {
    return send(res, 200, { ok: true });
  }

  const { data, errors } = validateInquiry(body);
  if (Object.keys(errors).length) {
    return send(res, 422, { ok: false, error: 'Please correct the highlighted fields.', fields: errors });
  }

  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  const to = process.env.MAIL_TO || DEFAULT_RECIPIENT;
  const email = buildInquiryEmail(data, new Date());

  try {
    if (!smtpConfigured()) {
      await sendViaFormSubmit(to, data, email, getSiteOrigin(req));
      return send(res, 200, { ok: true, submittedAt: email.submittedAt });
    }
    const info = await getTransporter().sendMail({
      from,
      to,
      replyTo: { name: data.name, address: data.email },
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    if (!info || (info.rejected && info.rejected.length && !(info.accepted && info.accepted.length))) {
      throw new Error('Recipient rejected by SMTP server');
    }
    return send(res, 200, { ok: true, submittedAt: email.submittedAt });
  } catch (err) {
    console.error('[send-inquiry] Email delivery failed:', err && err.message);
    cachedTransporter = null;
    return send(res, 502, {
      ok: false,
      error: 'We could not send your inquiry right now. Please try again in a moment, or email us directly at adsilva@absolutemotion.in.',
    });
  }
};
