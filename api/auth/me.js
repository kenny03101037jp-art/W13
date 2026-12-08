const { getSessionUser } = require('../_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: '尚未登入' });
  }
  return res.status(200).json({ user: { id: user.id, username: user.username } });
};
