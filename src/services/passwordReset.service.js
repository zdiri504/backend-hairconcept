const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const { execute } = require('../config/db');
const { sendPasswordResetEmail } = require('./mail.service');
const passwordResetModel = require('../models/passwordReset.model');

const RESET_TOKEN_TTL_MINUTES = 15;
const MAX_REQUESTS_PER_HOUR = 5;
const MIN_SECONDS_BETWEEN_REQUESTS = 60;

const ENTITY_CONFIG = {
  client: {
    tables: ['clients', 'utilisateurs'],
    accountType: 'client',
    resetPath: '/reset-password'
  },
  admin: {
    tables: ['administrateurs'],
    accountType: 'admin',
    resetPath: '/reset-password'
  }
};

const ensureEntity = (entity) => {
  if (!ENTITY_CONFIG[entity]) {
    const error = new Error('Invalid reset entity');
    error.statusCode = 400;
    throw error;
  }

  return ENTITY_CONFIG[entity];
};

const generateResetToken = () => crypto.randomBytes(32).toString('hex');
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const findAdminByEmail = async (email) => {
  const [rows] = await execute(
    `SELECT id, email
     FROM administrateurs
     WHERE email = ?
     LIMIT 1`,
    [email]
  );

  return rows.length > 0 ? rows[0] : null;
};

const resolvePasswordColumnByTable = (table) => {
  if (table === 'users' || table === 'admins') {
    return 'password_hash';
  }
  return 'mot_de_passe_hash';
};

const checkResetThrottle = async ({ email, entity }) => {
  const recentRequests = await passwordResetModel.countRecentRequests({ email, entity });

  if (recentRequests >= MAX_REQUESTS_PER_HOUR) {
    const error = new Error('Trop de demandes de réinitialisation. Réessayez plus tard.');
    error.statusCode = 429;
    throw error;
  }

  const lastRequestAt = await passwordResetModel.getLastRequestAt({ email, entity });

  if (!lastRequestAt) {
    return;
  }

  const lastCreatedAt = new Date(lastRequestAt).getTime();
  const elapsedSeconds = Math.floor((Date.now() - lastCreatedAt) / 1000);

  if (elapsedSeconds < MIN_SECONDS_BETWEEN_REQUESTS) {
    const error = new Error('Veuillez patienter avant de demander un nouveau lien.');
    error.statusCode = 429;
    throw error;
  }
};

const forgotPassword = async ({ entity, email, requestIp = null, userAgent = null }) => {
  const { tables, accountType, resetPath } = ensureEntity(entity);
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail) {
    const error = new Error('Email requis');
    error.statusCode = 400;
    throw error;
  }

  await checkResetThrottle({ email: normalizedEmail, entity });

  let user = null;
  let matchedTable = null;

  for (const table of tables) {
    const [rows] = await execute(`SELECT id, email FROM ${table} WHERE email = ? LIMIT 1`, [normalizedEmail]);
    if (rows.length > 0) {
      user = rows[0];
      matchedTable = table;
      break;
    }
  }

  if (!user || !matchedTable) {
    return {
      message:
        'Si cette adresse email existe, un lien de réinitialisation a été envoyé.'
    };
  }

  const rawToken = generateResetToken();
  const tokenHash = hashToken(rawToken);
  const expireAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await passwordResetModel.createResetTokenRecord({
    email: normalizedEmail,
    entity,
    userTable: matchedTable,
    userId: user.id,
    tokenHash,
    expiresAt: expireAt,
    requestIp,
    userAgent
  });

  const frontendResetUrl = process.env.FRONTEND_RESET_URL || process.env.FRONTEND_URL || 'http://localhost:3000/reset-password';
  const separator = frontendResetUrl.includes('?') ? '&' : '?';
  const resetLink = `${frontendResetUrl}${separator}token=${encodeURIComponent(rawToken)}&type=${entity}`;

  await sendPasswordResetEmail({
    to: user.email,
    resetLink,
    accountType
  });

  return {
    message:
      'Si cette adresse email existe, un lien de réinitialisation a été envoyé.'
  };
};

const forgotPasswordAdminOnly = async ({ email }) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail) {
    const error = new Error('Email requis');
    error.statusCode = 400;
    throw error;
  }

  const admin = await findAdminByEmail(normalizedEmail);

  if (!admin) {
    return {
      message: 'Si cette adresse email admin existe, un lien de réinitialisation a été envoyé.'
    };
  }

  const rawToken = generateResetToken();
  const tokenHash = hashToken(rawToken);
  const expireAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await execute(
    `UPDATE administrateurs
     SET reset_token = ?, reset_token_expiration = ?
     WHERE id = ?`,
    [tokenHash, expireAt, admin.id]
  );

  const frontendBaseUrl = process.env.FRONTEND_URL || 'http://localhost:5174';
  const resetLink = `${frontendBaseUrl}/reset-password-admin?token=${encodeURIComponent(rawToken)}`;

  await sendPasswordResetEmail({
    to: normalizedEmail,
    resetLink,
    accountType: 'admin'
  });

  return {
    message: 'Si cette adresse email admin existe, un lien de réinitialisation a été envoyé.'
  };
};

const resetPasswordAdminOnly = async ({ token, newPassword }) => {
  if (!token || token.length < 20) {
    const error = new Error('Token invalide');
    error.statusCode = 400;
    throw error;
  }

  if (!newPassword || String(newPassword).length < 8) {
    const error = new Error('Le mot de passe doit contenir au moins 8 caractères.');
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(token);

  const [rows] = await execute(
    `SELECT id, reset_token_expiration
     FROM administrateurs
     WHERE reset_token = ?
     LIMIT 1`,
    [tokenHash]
  );

  if (rows.length === 0) {
    const error = new Error('Token invalide ou expiré');
    error.statusCode = 400;
    throw error;
  }

  const admin = rows[0];

  if (!admin.reset_token_expiration || new Date(admin.reset_token_expiration) < new Date()) {
    await execute(
      `UPDATE administrateurs
       SET reset_token = NULL,
           reset_token_expiration = NULL
       WHERE id = ?`,
      [admin.id]
    );

    const error = new Error('Token expiré');
    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await execute(
    `UPDATE administrateurs
     SET mot_de_passe_hash = ?,
         reset_token = NULL,
         reset_token_expiration = NULL
     WHERE id = ?`,
    [passwordHash, admin.id]
  );

  return {
    message: 'Mot de passe administrateur réinitialisé avec succès.'
  };
};

const resetPassword = async ({ entity, token, newPassword }) => {
  ensureEntity(entity);

  if (!token || token.length < 20) {
    const error = new Error('Token invalide');
    error.statusCode = 400;
    throw error;
  }

  if (!newPassword || String(newPassword).length < 8) {
    const error = new Error('Le mot de passe doit contenir au moins 8 caractères.');
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(token);

  const resetToken = await passwordResetModel.findByTokenHash({ tokenHash, entity });

  if (!resetToken) {
    const error = new Error('Token invalide ou expiré');
    error.statusCode = 400;
    throw error;
  }

  if (resetToken.consumed_at) {
    const error = new Error('Ce lien a déjà été utilisé.');
    error.statusCode = 400;
    throw error;
  }

  if (!resetToken.expires_at || new Date(resetToken.expires_at) < new Date()) {
    await passwordResetModel.markConsumed(resetToken.id);

    const error = new Error('Token expiré');
    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const passwordColumn = resolvePasswordColumnByTable(resetToken.user_table);

  await execute(
    `UPDATE ${resetToken.user_table}
     SET ${passwordColumn} = ?
     WHERE id = ?`,
    [passwordHash, resetToken.user_id]
  );

  await passwordResetModel.markConsumed(resetToken.id);

  await passwordResetModel.consumeOtherActiveTokensForUser({
    email: resetToken.email,
    entity: resetToken.entity,
    userId: resetToken.user_id,
    excludeId: resetToken.id
  });

  return {
    message: 'Mot de passe réinitialisé avec succès.'
  };
};

module.exports = {
  forgotPassword,
  resetPassword,
  forgotPasswordAdminOnly,
  resetPasswordAdminOnly
};
