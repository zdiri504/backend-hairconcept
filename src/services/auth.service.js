const bcrypt = require('bcryptjs');

const { execute } = require('../config/db');
const { createToken } = require('../utils/jwt');
const {
  ensureClientRecommendationProfile,
  trackClientLogin
} = require('./recommendationTracking.service');

const isBcryptHash = (value) => typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);

const comparePasswordSafe = async (plainPassword, storedHash) => {
  if (!isBcryptHash(storedHash)) {
    return false;
  }

  try {
    return await bcrypt.compare(plainPassword, storedHash);
  } catch {
    return false;
  }
};

const findClientByEmail = async (email) => {
  const [clientRows] = await execute(
    'SELECT id, nom AS name, email, mot_de_passe_hash AS password_hash FROM clients WHERE email = ? LIMIT 1',
    [email]
  );

  if (clientRows.length > 0) {
    return { ...clientRows[0], sourceTable: 'clients' };
  }

  const [legacyRows] = await execute(
    'SELECT id, nom AS name, email, mot_de_passe_hash AS password_hash FROM utilisateurs WHERE email = ? LIMIT 1',
    [email]
  );

  if (legacyRows.length > 0) {
    return { ...legacyRows[0], sourceTable: 'utilisateurs' };
  }

  return null;
};

const register = async ({ name, fullName, email, password, confirmPassword }) => {
  const normalizedName = String(fullName ?? name ?? '').trim();
  const normalizedEmail = String(email ?? '').trim().toLowerCase();

  if (!normalizedName) {
    const error = new Error('Full name is required');
    error.statusCode = 400;
    throw error;
  }

  if (!normalizedEmail) {
    const error = new Error('Email is required');
    error.statusCode = 400;
    throw error;
  }

  if (!password || String(password).length < 6) {
    const error = new Error('Password must be at least 6 characters long');
    error.statusCode = 400;
    throw error;
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    const error = new Error('Passwords do not match');
    error.statusCode = 400;
    throw error;
  }

  const existingUser = await findClientByEmail(normalizedEmail);

  if (existingUser) {
    const error = new Error('Email already in use');
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [result] = await execute(
    'INSERT INTO clients (nom, email, mot_de_passe_hash) VALUES (?, ?, ?)',
    [normalizedName, normalizedEmail, passwordHash]
  );

  await ensureClientRecommendationProfile(result.insertId);

  const user = { id: result.insertId, name: normalizedName, email: normalizedEmail, role: 'client' };
  const token = createToken(user);

  return { user, token };
};

const login = async ({ email, password }) => {
  const userRow = await findClientByEmail(email);

  if (!userRow) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await comparePasswordSafe(password, userRow.password_hash);

  if (!isPasswordValid) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  const user = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: 'client'
  };

  if (userRow.sourceTable === 'clients') {
    await trackClientLogin(user.id);
  }

  const token = createToken(user);

  return { user, token };
};

const loginAdmin = async ({ email, password }) => {
  const [rows] = await execute(
    'SELECT id, nom AS name, email, mot_de_passe_hash AS password_hash FROM administrateurs WHERE email = ? LIMIT 1',
    [email]
  );

  if (rows.length === 0) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  const adminRow = rows[0];
  const isPasswordValid = await comparePasswordSafe(password, adminRow.password_hash);

  if (!isPasswordValid) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  const user = {
    id: adminRow.id,
    name: adminRow.name,
    email: adminRow.email,
    role: 'admin'
  };

  const token = createToken(user);

  return { user, token };
};

const getUserById = async (userId) => {
  const [clientRows] = await execute(
    'SELECT id, nom AS name, email, cree_le AS created_at FROM clients WHERE id = ? LIMIT 1',
    [userId]
  );

  if (clientRows.length > 0) {
    return { ...clientRows[0], role: 'client' };
  }

  const [legacyRows] = await execute(
    'SELECT id, nom AS name, email, cree_le AS created_at FROM utilisateurs WHERE id = ? LIMIT 1',
    [userId]
  );

  if (legacyRows.length > 0) {
    return { ...legacyRows[0], role: 'client' };
  }

  const [adminRows] = await execute(
    'SELECT id, nom AS name, email, cree_le AS created_at FROM administrateurs WHERE id = ? LIMIT 1',
    [userId]
  );

  if (adminRows.length > 0) {
    return { ...adminRows[0], role: 'admin' };
  }

  if (legacyRows.length === 0 && clientRows.length === 0 && adminRows.length === 0) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }
};

module.exports = {
  register,
  login,
  loginAdmin,
  getUserById
};
