const { execute } = require('../config/db');

const getAllServices = async () => {
  const [rows] = await execute(
    `SELECT id, nom AS name, description, prix AS price,
            duree_minutes AS duration_minutes,
            duree_minutes AS duration,
            type_service AS kind,
            actif AS active,
            cree_le AS created_at
     FROM services
     ORDER BY id DESC`
  );
  return rows;
};

const getServiceById = async (serviceId) => {
  const [rows] = await execute(
    'SELECT id, nom AS name, description, prix AS price, duree_minutes AS duration_minutes, cree_le AS created_at FROM services WHERE id = ?',
    [serviceId]
  );

  if (rows.length === 0) {
    const error = new Error('Service not found');
    error.statusCode = 404;
    throw error;
  }

  return rows[0];
};

const createService = async ({ name, description = null, price, duration_minutes }) => {
  const [result] = await execute(
    'INSERT INTO services (nom, description, prix, duree_minutes) VALUES (?, ?, ?, ?)',
    [name, description, price, duration_minutes]
  );

  return getServiceById(result.insertId);
};

const updateService = async (serviceId, payload) => {
  const currentService = await getServiceById(serviceId);

  const updatedService = {
    name: payload.name ?? currentService.name,
    description: payload.description ?? currentService.description,
    price: payload.price ?? currentService.price,
    duration_minutes: payload.duration_minutes ?? currentService.duration_minutes
  };

  await execute(
    'UPDATE services SET nom = ?, description = ?, prix = ?, duree_minutes = ? WHERE id = ?',
    [
      updatedService.name,
      updatedService.description,
      updatedService.price,
      updatedService.duration_minutes,
      serviceId
    ]
  );

  return getServiceById(serviceId);
};

const deleteService = async (serviceId) => {
  await getServiceById(serviceId);
  await execute('DELETE FROM services WHERE id = ?', [serviceId]);
};

module.exports = {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService
};
