const { execute } = require('../config/db');

const resolveTableByRole = (role) => (role === 'admin' ? 'administrateurs' : 'clients');

const getMyProfile = async (authUser) => {
  const table = resolveTableByRole(authUser.role);
  const [rows] = await execute(
    `SELECT id, nom AS name, email, telephone AS phone, cree_le AS created_at FROM ${table} WHERE id = ? LIMIT 1`,
    [authUser.id]
  );

  if (rows.length === 0) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  const row = rows[0];

  return {
    id: row.id,
    fullName: row.name,
    email: row.email,
    phone: row.phone || '',
    createdAt: row.created_at,
    role: authUser.role
  };
};

const updateMyProfile = async (authUser, payload) => {
  const table = resolveTableByRole(authUser.role);
  const current = await getMyProfile(authUser);

  const fullName = payload.fullName ?? current.fullName;
  const email = payload.email ?? current.email;
  const phone = payload.phone ?? current.phone;

  await execute(`UPDATE ${table} SET nom = ?, email = ?, telephone = ? WHERE id = ?`, [
    fullName,
    email,
    phone,
    authUser.id
  ]);

  return {
    ...current,
    fullName,
    email,
    phone
  };
};

module.exports = {
  getMyProfile,
  updateMyProfile
};
