const { execute } = require('../config/db');
const { trackServiceUsage } = require('./recommendationTracking.service');

const SLOT_LIST = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const mapAppointment = (row) => ({
  id: row.id,
  serviceId: String(row.service_id),
  serviceName: row.service_name,
  date: row.date,
  slot: row.slot,
  barberName: row.barber_name || '',
  status: row.status,
  clientId: row.client_id,
  clientName: row.client_name,
  note: row.notes,
  total: Number(row.total_price || 0)
});

const getAllAppointments = async () => {
  const [rows] = await execute(
    `SELECT a.id, a.service_id, s.nom AS service_name, a.date_rdv AS date, a.creneau AS slot, a.statut AS status,
            b.nom AS barber_name, a.client_id, a.nom_client AS client_name, a.notes, a.prix_total AS total_price
     FROM rendez_vous a
     LEFT JOIN services s ON s.id = a.service_id
     LEFT JOIN barbiers b ON b.id = a.barbier_id
     ORDER BY a.date_rdv ASC, a.creneau ASC`
  );

  return rows.map(mapAppointment);
};

const getAppointmentById = async (appointmentId) => {
  const [rows] = await execute(
    `SELECT a.id, a.service_id, s.nom AS service_name, a.date_rdv AS date, a.creneau AS slot, a.statut AS status,
            b.nom AS barber_name, a.client_id, a.nom_client AS client_name, a.notes, a.prix_total AS total_price
     FROM rendez_vous a
     LEFT JOIN services s ON s.id = a.service_id
     LEFT JOIN barbiers b ON b.id = a.barbier_id
     WHERE a.id = ?`,
    [appointmentId]
  );

  if (rows.length === 0) {
    const error = new Error('Appointment not found');
    error.statusCode = 404;
    throw error;
  }

  return mapAppointment(rows[0]);
};

const createAppointment = async ({
  clientName,
  serviceId,
  date,
  slot,
  barberId = null,
  note = null,
  user
}) => {
  const service_id = Number(serviceId);

  const [serviceRows] = await execute('SELECT id FROM services WHERE id = ?', [service_id]);

  if (serviceRows.length === 0) {
    const error = new Error('Selected service does not exist');
    error.statusCode = 400;
    throw error;
  }

  const [servicePriceRows] = await execute('SELECT prix AS price FROM services WHERE id = ? LIMIT 1', [service_id]);
  const servicePrice = Number(servicePriceRows[0]?.price || 0);

  const resolvedClientName = clientName || user?.name || 'Client';
  const resolvedClientId = user?.role === 'client' ? user.id : null;

  const [result] = await execute(
    `INSERT INTO rendez_vous (
      client_id, nom_client, service_id, barbier_id, date_rdv, creneau, statut, notes, prix_total
    ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [resolvedClientId, resolvedClientName, service_id, barberId || null, date, slot, note, servicePrice]
  );

  if (resolvedClientId) {
    await trackServiceUsage(Number(resolvedClientId), service_id);
  }

  return getAppointmentById(result.insertId);
};

const getAvailableSlots = async (date) => {
  const [blockedRows] = await execute(
    'SELECT creneau AS slot FROM creneaux_bloques WHERE date = ?',
    [date]
  );

  const [bookedRows] = await execute(
    `SELECT creneau AS slot FROM rendez_vous WHERE date_rdv = ? AND statut IN ('pending', 'confirmed', 'completed')`,
    [date]
  );

  const unavailable = new Set([
    ...blockedRows.map((row) => row.slot),
    ...bookedRows.map((row) => row.slot)
  ]);

  return SLOT_LIST.filter((slot) => !unavailable.has(slot));
};

const getAppointmentHistory = async (authUser) => {
  const [rows] = await execute(
    `SELECT a.id, a.service_id, s.nom AS service_name, a.date_rdv AS date, a.creneau AS slot, a.statut AS status,
            b.nom AS barber_name, a.client_id, a.nom_client AS client_name, a.notes, a.prix_total AS total_price
     FROM rendez_vous a
     LEFT JOIN services s ON s.id = a.service_id
     LEFT JOIN barbiers b ON b.id = a.barbier_id
     WHERE (? IS NULL OR a.client_id = ?)
     ORDER BY a.date_rdv DESC, a.creneau DESC`,
    [authUser?.role === 'client' ? authUser.id : null, authUser?.role === 'client' ? authUser.id : null]
  );

  return rows.map(mapAppointment);
};

const updateAppointmentStatus = async (appointmentId, status) => {
  await getAppointmentById(appointmentId);

  await execute('UPDATE rendez_vous SET statut = ? WHERE id = ?', [status, appointmentId]);

  return getAppointmentById(appointmentId);
};

const cancelAppointment = async (appointmentId, authUser) => {
  const appointment = await getAppointmentById(appointmentId);

  if (authUser?.role === 'client' && appointment.clientId && Number(appointment.clientId) !== Number(authUser.id)) {
    const error = new Error('Forbidden');
    error.statusCode = 403;
    throw error;
  }

  await execute('UPDATE rendez_vous SET statut = ? WHERE id = ?', ['cancelled', appointmentId]);
  return { success: true };
};

const deleteAppointment = async (appointmentId) => {
  await getAppointmentById(appointmentId);
  await execute('DELETE FROM rendez_vous WHERE id = ?', [appointmentId]);
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  getAvailableSlots,
  getAppointmentHistory,
  updateAppointmentStatus,
  cancelAppointment,
  deleteAppointment
};
