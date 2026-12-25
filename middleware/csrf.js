const crypto = require('crypto');

const COOKIE_NAME = 'nwp_csrf';
const MUTATING_PUBLIC_PATHS = new Set(['/api/project-reviews']);

const issueToken = (res) => {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(COOKIE_NAME, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 2 * 60 * 60 * 1000,
  });
  return token;
};

module.exports = (req, res, next) => {
  if (!req.cookies?.[COOKIE_NAME]) issueToken(res);
  if (!MUTATING_PUBLIC_PATHS.has(req.path) || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const cookieToken = req.cookies?.[COOKIE_NAME] || '';
  const headerToken = String(req.get('x-csrf-token') || '');
  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length || !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))) {
    return res.status(403).json({ error: 'csrf_failed' });
  }
  return next();
};
