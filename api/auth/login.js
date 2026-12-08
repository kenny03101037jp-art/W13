const { getSql, ensureTables } = require('../_db');
const { verifyPassword, setSessionCookie } = require('../_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: '請輸入帳號與密碼' });
    }

    const sql = getSql();
    await ensureTables(sql);

    const rows = await sql`
      SELECT id, username, password_hash
      FROM users
      WHERE username = ${username}
    `;

    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: '帳號或密碼錯誤' });
    }

    const user = { id: rows[0].id, username: rows[0].username };
    setSessionCookie(res, user);
    return res.status(200).json({ user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: '登入失敗，請稍後再試' });
  }
};
