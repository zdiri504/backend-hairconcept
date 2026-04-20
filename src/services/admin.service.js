const { execute } = require('../config/db');

const mapAppointment = (row) => ({
  id: row.id,
  clientId: String(row.client_id || ''),
  clientName: row.client_name,
  serviceName: row.service_name,
  barberName: row.barber_name || '',
  date: row.date,
  slot: row.slot,
  status: row.status,
  total: Number(row.total_price || row.service_price || 0)
});

const getDashboardStats = async () => {
  const [todayRows] = await execute(
    `SELECT COUNT(*) AS count FROM rendez_vous WHERE date_rdv = CURDATE()`
  );

  const [weekRows] = await execute(
    `SELECT COUNT(*) AS count
     FROM rendez_vous
     WHERE YEARWEEK(date_rdv, 1) = YEARWEEK(CURDATE(), 1)`
  );

  const [revenueRows] = await execute(
    `SELECT COALESCE(SUM(prix_total), 0) AS revenue
     FROM rendez_vous
     WHERE DATE_FORMAT(date_rdv, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')
       AND statut IN ('confirmed', 'completed')`
  );

  const [newClientsRows] = await execute(
    `SELECT COUNT(*) AS count
     FROM clients
     WHERE DATE_FORMAT(cree_le, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')`
  );

  return {
    appointmentsToday: Number(todayRows[0].count || 0),
    appointmentsWeek: Number(weekRows[0].count || 0),
    revenueMonth: Number(revenueRows[0].revenue || 0),
    newClientsMonth: Number(newClientsRows[0].count || 0)
  };
};

const getRevenueSeries = async () => {
  const [rows] = await execute(
    `SELECT DATE_FORMAT(date_rdv, '%a') AS label,
            DATE(date_rdv) AS day,
            COALESCE(SUM(prix_total), 0) AS revenue,
            COUNT(*) AS bookings
     FROM rendez_vous
     WHERE date_rdv >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(date_rdv)
     ORDER BY day ASC`
  );

  return rows.map((row) => ({
    label: row.label,
    revenue: Number(row.revenue || 0),
    bookings: Number(row.bookings || 0)
  }));
};

const getAppointments = async () => {
  const [rows] = await execute(
    `SELECT a.id, a.client_id, a.nom_client AS client_name, a.date_rdv AS date, a.creneau AS slot, a.statut AS status,
            a.prix_total AS total_price, s.nom AS service_name, s.prix AS service_price,
            b.nom AS barber_name
     FROM rendez_vous a
     LEFT JOIN services s ON s.id = a.service_id
     LEFT JOIN barbiers b ON b.id = a.barbier_id
     ORDER BY a.date_rdv DESC, a.creneau DESC`
  );

  return rows.map(mapAppointment);
};

const updateAppointmentStatus = async (id, status) => {
  await execute('UPDATE rendez_vous SET statut = ? WHERE id = ?', [status, id]);
  return getAppointments();
};

const getBlockedSlots = async () => {
  const [rows] = await execute(
    'SELECT id, date, creneau AS slot, raison AS reason FROM creneaux_bloques ORDER BY date DESC, creneau DESC'
  );
  return rows;
};

const createBlockedSlot = async ({ date, slot, reason }) => {
  await execute(
    'INSERT INTO creneaux_bloques (date, creneau, raison) VALUES (?, ?, ?)',
    [date, slot, reason]
  );
  return getBlockedSlots();
};

const getServices = async () => {
  const [rows] = await execute(
    'SELECT id, nom AS name, duree_minutes AS duration, prix AS price, actif AS active FROM services ORDER BY id DESC'
  );
  return rows;
};

const createService = async ({ name, duration, price, active }) => {
  await execute(
    'INSERT INTO services (nom, duree_minutes, prix, actif) VALUES (?, ?, ?, ?)',
    [name, duration, price, active ? 1 : 0]
  );
  return getServices();
};

const updateService = async ({ id, name, duration, price, active }) => {
  await execute(
    'UPDATE services SET nom = ?, duree_minutes = ?, prix = ?, actif = ? WHERE id = ?',
    [name, duration, price, active ? 1 : 0, id]
  );
  return getServices();
};

const deleteService = async (id) => {
  await execute('DELETE FROM services WHERE id = ?', [id]);
  return getServices();
};

const getProducts = async () => {
  const [rows] = await execute(
    'SELECT id, nom AS name, categorie AS category, prix AS price, stock FROM produits ORDER BY id DESC'
  );
  return rows;
};

const createProduct = async ({ name, category, price, stock }) => {
  await execute(
    'INSERT INTO produits (nom, categorie, prix, stock) VALUES (?, ?, ?, ?)',
    [name, category, price, stock]
  );
  return getProducts();
};

const updateProduct = async ({ id, name, category, price, stock }) => {
  await execute(
    'UPDATE produits SET nom = ?, categorie = ?, prix = ?, stock = ? WHERE id = ?',
    [name, category, price, stock, id]
  );
  return getProducts();
};

const deleteProduct = async (id) => {
  await execute('DELETE FROM produits WHERE id = ?', [id]);
  return getProducts();
};

const getPromotions = async () => {
  const [rows] = await execute(
    `SELECT id, code, libelle AS label, pourcentage_reduction AS discountPercent,
            date_debut AS startsAt, date_fin AS endsAt, actif AS active
     FROM promotions
     ORDER BY id DESC`
  );
  return rows;
};

const createPromotion = async ({ code, label, discountPercent, startsAt, endsAt, active }) => {
  await execute(
    `INSERT INTO promotions (code, libelle, pourcentage_reduction, date_debut, date_fin, actif)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [code, label, discountPercent, startsAt, endsAt, active ? 1 : 0]
  );
  return getPromotions();
};

const updatePromotion = async ({ id, code, label, discountPercent, startsAt, endsAt, active }) => {
  await execute(
    `UPDATE promotions
     SET code = ?, libelle = ?, pourcentage_reduction = ?, date_debut = ?, date_fin = ?, actif = ?
     WHERE id = ?`,
    [code, label, discountPercent, startsAt, endsAt, active ? 1 : 0, id]
  );
  return getPromotions();
};

const deletePromotion = async (id) => {
  await execute('DELETE FROM promotions WHERE id = ?', [id]);
  return getPromotions();
};

const getClients = async () => {
  const [rows] = await execute(
    `SELECT c.id, c.nom AS fullName, c.email, c.telephone AS phone,
            DATE_FORMAT(c.cree_le, '%Y-%m-%d') AS joinedAt,
            COUNT(a.id) AS totalVisits
     FROM clients c
     LEFT JOIN rendez_vous a ON a.client_id = c.id
     GROUP BY c.id
     ORDER BY c.id DESC`
  );

  return rows.map((row) => ({
    ...row,
    totalVisits: Number(row.totalVisits || 0)
  }));
};

const getClientAppointments = async (clientId) => {
  const [rows] = await execute(
    `SELECT a.id, a.client_id, a.nom_client AS client_name, a.date_rdv AS date, a.creneau AS slot, a.statut AS status,
            a.prix_total AS total_price, s.nom AS service_name, s.prix AS service_price,
            b.nom AS barber_name
     FROM rendez_vous a
     LEFT JOIN services s ON s.id = a.service_id
     LEFT JOIN barbiers b ON b.id = a.barbier_id
     WHERE a.client_id = ?
     ORDER BY a.date_rdv DESC, a.creneau DESC`,
    [clientId]
  );

  return rows.map(mapAppointment);
};

module.exports = {
  getDashboardStats,
  getRevenueSeries,
  getAppointments,
  updateAppointmentStatus,
  getBlockedSlots,
  createBlockedSlot,
  getServices,
  createService,
  updateService,
  deleteService,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getClients,
  getClientAppointments
};
