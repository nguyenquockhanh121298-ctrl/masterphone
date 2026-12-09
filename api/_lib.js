const crypto = require('crypto');

function redisConf() {
  const e = process.env;
  let url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL;
  let token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    // Vercel có thể thêm tiền tố tuỳ chọn, ví dụ STORAGE_KV_REST_API_URL
    for (const k of Object.keys(e)) {
      if (!url && /(KV_REST_API_URL|REDIS_REST_URL)$/.test(k)) url = e[k];
      if (!token && /(KV_REST_API_TOKEN|REDIS_REST_TOKEN)$/.test(k) && !/READ_ONLY/.test(k)) token = e[k];
    }
  }
  return { url, token };
}

async function redis(...cmd) {
  const { url, token } = redisConf();
  if (!url || !token) throw Object.assign(new Error('Chưa kết nối cơ sở dữ liệu (Upstash Redis)'), { status: 500 });
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

function adminToken() {
  const pw = String(process.env.ADMIN_PASSWORD || '').trim();
  if (!pw) return null;
  return crypto.createHmac('sha256', pw).update('masterphone-admin').digest('hex');
}

function isAdmin(req) {
  const t = adminToken();
  const got = String(req.headers['x-admin-token'] || '');
  if (!t || got.length !== t.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(t));
}

function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; }
}

function send(res, status, obj) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(obj);
}

function wrap(fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) { console.error(e); send(res, e.status || 500, { error: e.message || 'Lỗi máy chủ' }); }
  };
}

module.exports = { redis, adminToken, isAdmin, body, send, wrap };
