const { getSql, ensureTables } = require('./_db');
const { getSessionUser } = require('./_auth');

module.exports = async function handler(req, res) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: '請先登入會員' });
  }

  try {
    const sql = getSql();
    await ensureTables(sql);

    if (req.method === 'GET') {
      const items = await sql`
        SELECT id, name, category, size, note, created_at
        FROM oak_crown_items
        WHERE user_id = ${user.id}
        ORDER BY created_at DESC, id DESC
      `;
      return res.status(200).json({ items });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const name = String(body.name || '').trim();
      const category = String(body.category || '').trim();
      const size = String(body.size || '').trim();
      const note = String(body.note || '').trim();

      if (!name || !category || !size) {
        return res.status(400).json({ error: '名字、種類與體型為必填欄位' });
      }

      const inserted = await sql`
        INSERT INTO oak_crown_items (user_id, name, category, size, note)
        VALUES (${user.id}, ${name}, ${category}, ${size}, ${note})
        RETURNING id, name, category, size, note, created_at
      `;
      return res.status(201).json({ item: inserted[0] });
    }

    if (req.method === 'DELETE') {
      const idParam = (req.query && req.query.id) || (req.body && req.body.id);
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: '無效的項目 ID' });
      }

      const deleted = await sql`
        DELETE FROM oak_crown_items
        WHERE id = ${id} AND user_id = ${user.id}
        RETURNING id
      `;
      if (deleted.length === 0) {
        return res.status(404).json({ error: '找不到該項目或無權限刪除' });
      }
      return res.status(200).json({ ok: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Items API error:', err);
    return res.status(500).json({ error: '伺服器發生錯誤，請稍後再試' });
  }
};
