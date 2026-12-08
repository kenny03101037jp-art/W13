const { getSql, ensureTables } = require('../_db');
const { hashPassword, setSessionCookie } = require('../_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || username.length < 2 || username.length > 32) {
      return res.status(400).json({ error: '帳號長度需為 2 到 32 個字元' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: '密碼長度至少需要 6 個字元' });
    }

    const sql = getSql();
    await ensureTables(sql);

    const existing = await sql`SELECT id FROM users WHERE username = ${username}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: '此帳號已被註冊，請換一個帳號名稱' });
    }

    const passwordHash = hashPassword(password);
    const inserted = await sql`
      INSERT INTO users (username, password_hash)
      VALUES (${username}, ${passwordHash})
      RETURNING id, username
    `;

    const user = inserted[0];
    setSessionCookie(res, user);
    return res.status(201).json({ user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: '註冊失敗，請稍後再試' });
  }
};
