const { execute } = require('../config/db');

const countRecentRequests = async ({ email, entity }) => {
  const [rows] = await execute(
    `SELECT COUNT(*) AS total
     FROM password_resets
     WHERE email = ? AND entity = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
    [email, entity]
  );

  return Number(rows[0]?.total || 0);
};

const getLastRequestAt = async ({ email, entity }) => {
  const [rows] = await execute(
    `SELECT created_at
     FROM password_resets
     WHERE email = ? AND entity = ?
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, entity]
  );

  return rows.length === 0 ? null : rows[0].created_at;
};

const createResetTokenRecord = async ({
  email,
  entity,
  userTable,
  userId,
  tokenHash,
  expiresAt,
  requestIp,
  userAgent
}) => {
  await execute(
    `INSERT INTO password_resets
      (email, entity, user_table, user_id, token_hash, expires_at, request_ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [email, entity, userTable, userId, tokenHash, expiresAt, requestIp, userAgent]
  );
};

const findByTokenHash = async ({ tokenHash, entity }) => {
  const [rows] = await execute(
    `SELECT id, email, entity, user_table, user_id, expires_at, consumed_at
     FROM password_resets
     WHERE token_hash = ? AND entity = ?
     LIMIT 1`,
    [tokenHash, entity]
  );

  return rows.length === 0 ? null : rows[0];
};

const markConsumed = async (id) => {
  await execute('UPDATE password_resets SET consumed_at = NOW() WHERE id = ?', [id]);
};

const consumeOtherActiveTokensForUser = async ({ email, entity, userId, excludeId }) => {
  await execute(
    `UPDATE password_resets
     SET consumed_at = NOW()
     WHERE email = ?
       AND entity = ?
       AND user_id = ?
       AND consumed_at IS NULL
       AND id <> ?`,
    [email, entity, userId, excludeId]
  );
};

module.exports = {
  countRecentRequests,
  getLastRequestAt,
  createResetTokenRecord,
  findByTokenHash,
  markConsumed,
  consumeOtherActiveTokensForUser
};
