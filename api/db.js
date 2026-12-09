// Báo giá và phiếu bảo hành: chỉ chủ tiệm đọc / ghi.
const { redis, isAdmin, body, send, wrap } = require('./_lib');
const COLS = ['quotes', 'warranty'];

module.exports = wrap(async (req, res) => {
  if (!isAdmin(req)) return send(res, 401, { error: 'Cần đăng nhập' });
  const c = String(req.query.c || '');
  if (!COLS.includes(c)) return send(res, 400, { error: 'Sai bảng' });
  const key = 'col:' + c;
  const id = req.query.id ? String(req.query.id).slice(0, 100) : '';

  if (req.method === 'GET') {
    const flat = (await redis('HGETALL', key)) || [];
    const items = [];
    for (let i = 0; i < flat.length; i += 2) {
      try { items.push(Object.assign(JSON.parse(flat[i + 1]), { id: flat[i] })); } catch (e) {}
    }
    return send(res, 200, { items });
  }
  if (!id) return send(res, 400, { error: 'Thiếu id' });
  if (req.method === 'PUT') {
    await redis('HSET', key, id, JSON.stringify(body(req)));
    return send(res, 200, { ok: true });
  }
  if (req.method === 'DELETE') {
    await redis('HDEL', key, id);
    return send(res, 200, { ok: true });
  }
  send(res, 405, { error: 'Method not allowed' });
});
