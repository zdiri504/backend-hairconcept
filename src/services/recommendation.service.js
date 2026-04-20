const { execute } = require('../config/db');
const {
  ensureClientRecommendationProfile
} = require('./recommendationTracking.service');

const DAYS_INACTIVE_FOR_PROMO = 30;

// Résout le client connecté via JWT et garantit que toutes les recommandations
// sont strictement liées à son compte.

const getClientIdFromAuth = async (authUser) => {
  if (!authUser?.email) {
    const error = new Error('Unauthorized');
    error.statusCode = 401;
    throw error;
  }

  const [rows] = await execute('SELECT id FROM clients WHERE email = ? LIMIT 1', [authUser.email]);

  if (rows.length === 0) {
    const error = new Error('Client account not found');
    error.statusCode = 404;
    throw error;
  }

  return Number(rows[0].id);
};

const getProfile = async (clientId) => {
  const [rows] = await execute(
    `SELECT client_id, visite_count, last_login_at, last_activity_at
     FROM client_reco_profiles
     WHERE client_id = ?
     LIMIT 1`,
    [clientId]
  );

  return rows[0] || null;
};

const getClientUsage = async (clientId) => {
  const [rows] = await execute(
    `SELECT csu.service_id AS serviceId,
            csu.usage_count AS usageCount,
            csu.last_used_at AS lastUsedAt,
            s.nom AS name,
            s.description,
            s.prix AS price,
            s.duree_minutes AS duration,
            s.type_service AS kind
     FROM client_service_usage csu
     INNER JOIN services s ON s.id = csu.service_id
     WHERE csu.client_id = ? AND s.actif = 1
     ORDER BY csu.usage_count DESC, csu.last_used_at DESC`,
    [clientId]
  );

  return rows.map((row) => ({
    serviceId: String(row.serviceId),
    usageCount: Number(row.usageCount),
    lastUsedAt: row.lastUsedAt,
    name: row.name,
    description: row.description,
    price: Number(row.price || 0),
    duration: Number(row.duration || 0),
    kind: row.kind
  }));
};

// Retourne les services tendances globaux.
// Si aucune statistique n'existe encore, fallback sur les derniers services actifs.

const getGlobalPopularServices = async () => {
  const [rows] = await execute(
    `SELECT gss.service_id AS serviceId,
            gss.booking_count AS bookingCount,
            gss.last_booked_at AS lastBookedAt,
            s.nom AS name,
            s.description,
            s.prix AS price,
            s.duree_minutes AS duration,
            s.type_service AS kind
     FROM global_service_stats gss
     INNER JOIN services s ON s.id = gss.service_id
     WHERE s.actif = 1
     ORDER BY gss.booking_count DESC, gss.last_booked_at DESC
     LIMIT 5`
  );

  if (rows.length > 0) {
    return rows.map((row) => ({
      serviceId: String(row.serviceId),
      bookingCount: Number(row.bookingCount),
      name: row.name,
      description: row.description,
      price: Number(row.price || 0),
      duration: Number(row.duration || 0),
      kind: row.kind
    }));
  }

  const [fallbackRows] = await execute(
    `SELECT id AS serviceId, nom AS name, description, prix AS price,
            duree_minutes AS duration, type_service AS kind
     FROM services
     WHERE actif = 1
     ORDER BY id DESC
     LIMIT 5`
  );

  return fallbackRows.map((row) => ({
    serviceId: String(row.serviceId),
    bookingCount: 0,
    name: row.name,
    description: row.description,
    price: Number(row.price || 0),
    duration: Number(row.duration || 0),
    kind: row.kind
  }));
};

const getPackSuggestions = async (clientUsage, popularServices) => {
  const [packRows] = await execute(
    `SELECT id, nom, description, service_ids_json, remise_percent, actif
     FROM recommendation_packs
     WHERE actif = 1
     ORDER BY id DESC`
  );

  if (packRows.length === 0) {
    return [];
  }

  const frequentlyUsedIds = new Set(clientUsage.slice(0, 3).map((service) => String(service.serviceId)));
  const popularIds = new Set(popularServices.slice(0, 3).map((service) => String(service.serviceId)));

  return packRows
    .map((row) => {
      const serviceIds = JSON.parse(row.service_ids_json || '[]').map((id) => String(id));
      const matchedByHistory = serviceIds.some((id) => frequentlyUsedIds.has(id));
      const matchedByTrend = serviceIds.some((id) => popularIds.has(id));

      return {
        id: String(row.id),
        name: row.nom,
        description: row.description,
        serviceIds,
        discountPercent: Number(row.remise_percent || 0),
        reason: matchedByHistory
          ? 'Basé sur vos services les plus utilisés.'
          : matchedByTrend
            ? 'Pack tendance recommandé pour les nouveaux clients.'
            : 'Pack recommandé.'
      };
    })
    .filter((pack) => pack.serviceIds.length > 0);
};

// Détermine les promotions à proposer.
// Les clients inactifs (> 30 jours) reçoivent des offres plus agressives.

const getPromotionSuggestions = async (profile) => {
  const [rows] = await execute(
    `SELECT id, code, libelle, pourcentage_reduction, date_debut, date_fin
     FROM promotions
     WHERE actif = 1
       AND CURDATE() BETWEEN date_debut AND date_fin
     ORDER BY pourcentage_reduction DESC, id DESC`
  );

  const isInactive =
    profile?.last_activity_at &&
    new Date(profile.last_activity_at).getTime() <
      Date.now() - DAYS_INACTIVE_FOR_PROMO * 24 * 60 * 60 * 1000;

  if (!isInactive) {
    return rows.slice(0, 2).map((row) => ({
      id: String(row.id),
      code: row.code,
      label: row.libelle,
      discountPercent: Number(row.pourcentage_reduction),
      startsAt: row.date_debut,
      endsAt: row.date_fin,
      reason: 'Promotion active du moment.'
    }));
  }

  if (rows.length === 0) {
    return [
      {
        id: 'inactive-fallback',
        code: 'RETOUR10',
        label: 'Offre retour client inactif',
        discountPercent: 10,
        startsAt: null,
        endsAt: null,
        reason: 'Vous êtes inactif depuis un moment, voici une offre de retour.'
      }
    ];
  }

  return rows.slice(0, 3).map((row) => ({
    id: String(row.id),
    code: row.code,
    label: row.libelle,
    discountPercent: Number(row.pourcentage_reduction),
    startsAt: row.date_debut,
    endsAt: row.date_fin,
    reason: 'Vous êtes inactif depuis un moment, voici une promotion ciblée.'
  }));
};

const getRecommendationsForClient = async (authUser) => {
  // Initialisation automatique: même un nouveau client sans historique
  // est intégré avec un profil de recommandation vide.
  const clientId = await getClientIdFromAuth(authUser);
  await ensureClientRecommendationProfile(clientId);

  const profile = await getProfile(clientId);
  const clientUsage = await getClientUsage(clientId);
  const popularServices = await getGlobalPopularServices();

  const personalizedServices = clientUsage.length > 0
    ? clientUsage.slice(0, 3).map((service) => ({
        ...service,
        reason: 'Service que vous utilisez fréquemment.'
      }))
    : popularServices.slice(0, 3).map((service) => ({
        ...service,
        reason: 'Service populaire recommandé pour démarrer.'
      }));

  const packSuggestions = await getPackSuggestions(clientUsage, popularServices);
  const promotionSuggestions = await getPromotionSuggestions(profile);

  return {
    profile: {
      visitCount: Number(profile?.visite_count || 0),
      lastLoginAt: profile?.last_login_at || null,
      lastActivityAt: profile?.last_activity_at || null
    },
    personalizedServices,
    popularServices,
    packSuggestions,
    promotionSuggestions
  };
};

module.exports = {
  getRecommendationsForClient
};
