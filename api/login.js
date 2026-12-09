const crypto = require('crypto');
const { adminToken, isAdmin, body, send, wrap } = require('./_lib');

module.exports = wrap(async (req, res) => {
  if (req.method === 'GET') return send(res, 200, { ok: isAdmin(req) });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const pw = String(process.env.ADMIN_PASSWORD || '').trim().normalize('NFC');
  if (!pw) return send(res, 500, { error: 'Chưa đặt ADMIN_PASSWORD trên Vercel' });
  const given = String(body(req).password || '').trim().normalize('NFC');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    await new Promise(r => setTimeout(r, 800));
    return send(res, 401, { error: 'Sai mật khẩu' });
  }
  send(res, 200, { token: adminToken() });
});
