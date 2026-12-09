// Bảng giá + thông tin cửa hàng: ai cũng đọc được, chỉ chủ tiệm được lưu.
const { redis, isAdmin, body, send, wrap } = require('./_lib');

module.exports = wrap(async (req, res) => {
  if (req.method === 'GET') {
    const raw = await redis('GET', 'catalog');
    return send(res, 200, { data: raw ? JSON.parse(raw) : null });
  }
  if (req.method === 'POST') {
    if (!isAdmin(req)) return send(res, 401, { error: 'Cần đăng nhập' });
    const d = body(req);
    if (!d || !Array.isArray(d.models) || !Array.isArray(d.services)) return send(res, 400, { error: 'Dữ liệu không hợp lệ' });
    const old = await redis('GET', 'catalog');
    if (old) await redis('SET', 'catalog:backup', old);
    await redis('SET', 'catalog', JSON.stringify(d));
    return send(res, 200, { ok: true });
  }
  send(res, 405, { error: 'Method not allowed' });
});
