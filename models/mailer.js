require('dotenv').config();

const apiBaseUrl = (process.env.SENDPULSE_API_BASE_URL || 'https://api.sendpulse.com').replace(/\/$/, '');
let accessToken;
let accessTokenExpiresAt = 0;

const isEnabled = () => process.env.SENDPULSE_ENABLED === 'true';

const isPlaceholder = (value) => {
  const normalized = typeof value === 'string' ? value.trim() : '';
  return !normalized || normalized.startsWith('replace-with-');
};

const getErrorMessage = (data) => {
  if (typeof data === 'string') return data;
  return data?.error_description || data?.message || data?.error || 'SendPulse API request failed.';
};

const parseResponse = async (response) => {
  const body = await response.text();
  let data;

  try {
    data = body ? JSON.parse(body) : {};
  } catch {
    data = body;
  }

  if (!response.ok) {
    throw new Error(`SendPulse API error (${response.status}): ${getErrorMessage(data)}`);
  }

  return data;
};

const getAccessToken = async () => {
  if (accessToken && Date.now() < accessTokenExpiresAt) {
    return accessToken;
  }

  if (isPlaceholder(process.env.SENDPULSE_CLIENT_ID)
    || isPlaceholder(process.env.SENDPULSE_CLIENT_SECRET)) {
    throw new Error(
      'SendPulse API credentials are missing. Set SENDPULSE_CLIENT_ID and SENDPULSE_CLIENT_SECRET in .env.'
    );
  }

  const response = await fetch(`${apiBaseUrl}/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: process.env.SENDPULSE_CLIENT_ID,
      client_secret: process.env.SENDPULSE_CLIENT_SECRET,
    }),
  });
  const data = await parseResponse(response);

  if (!data.access_token) {
    throw new Error('SendPulse did not return an access token.');
  }

  accessToken = data.access_token;
  const expiresInSeconds = Number(data.expires_in) || 3600;
  accessTokenExpiresAt = Date.now() + Math.max(expiresInSeconds - 60, 60) * 1000;

  return accessToken;
};

const formatRecipients = (recipients = []) => (Array.isArray(recipients) ? recipients : [])
  .filter((recipient) => recipient && typeof recipient.email === 'string' && recipient.email.trim())
  .map(({ email, name }) => {
    const recipient = { email: email.trim() };
    if (typeof name === 'string' && name.trim()) recipient.name = name.trim();
    return recipient;
  });

const getConfiguredRecipients = () => {
  const recipients = [...new Set([
    process.env.RECIPIENT_EMAIL1,
    process.env.RECIPIENT_EMAIL2,
  ].map((email) => (typeof email === 'string' ? email.trim() : '')).filter(Boolean))]
    .map((email) => ({ email }));

  if (!recipients.length) {
    throw new Error('SendPulse recipients are missing. Set RECIPIENT_EMAIL1 or RECIPIENT_EMAIL2 in .env.');
  }

  return recipients;
};

const sendEmail = async (recipients, subject, text, html, options = {}) => {
  if (!isEnabled()) {
    console.log('SendPulse email sending is disabled.');
    return { skipped: true };
  }

  const fromEmail = process.env.SENDER_EMAIL;
  const fromName = process.env.SENDER_NAME;
  if (isPlaceholder(fromEmail) || isPlaceholder(fromName)) {
    throw new Error('SendPulse sender settings are missing. Set SENDER_EMAIL and SENDER_NAME in .env.');
  }

  const to = formatRecipients(
    Array.isArray(recipients) && recipients.length ? recipients : getConfiguredRecipients()
  );
  if (!to.length) {
    throw new Error('SendPulse recipients are invalid or missing.');
  }

  const token = await getAccessToken();

  const email = {
    html: Buffer.from(html || '', 'utf8').toString('base64'),
    text: text || '',
    subject,
    from: { email: fromEmail, name: fromName },
    to,
  };

  if (options.replyTo) {
    email.reply_to = {
      email: options.replyTo,
      name: options.replyToName || '',
    };
  }

  const cc = formatRecipients(options.cc);
  if (cc.length > 0) {
    email.cc = cc;
  }

  const response = await fetch(`${apiBaseUrl}/smtp/emails`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });
  const data = await parseResponse(response);

  console.log('Email sent successfully through SendPulse.');
  return data;
};

module.exports = { sendEmail, getConfiguredRecipients };
