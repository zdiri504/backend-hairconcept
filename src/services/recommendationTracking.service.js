const { execute } = require('../config/db');

const ensureClientRecommendationProfile = async (clientId) => {
  await execute(
    `INSERT INTO client_reco_profiles (client_id, visite_count)
     VALUES (?, 0)
     ON DUPLICATE KEY UPDATE client_id = VALUES(client_id)`,
    [clientId]
  );
};

const trackClientLogin = async (clientId) => {
  await ensureClientRecommendationProfile(clientId);
  await execute(
    `UPDATE client_reco_profiles
     SET visite_count = visite_count + 1,
         last_login_at = NOW(),
         last_activity_at = NOW()
     WHERE client_id = ?`,
    [clientId]
  );
};

const trackServiceUsage = async (clientId, serviceId) => {
  await ensureClientRecommendationProfile(clientId);

  await execute(
    `INSERT INTO client_service_usage (client_id, service_id, usage_count, last_used_at)
     VALUES (?, ?, 1, NOW())
     ON DUPLICATE KEY UPDATE
       usage_count = usage_count + 1,
       last_used_at = NOW()`,
    [clientId, serviceId]
  );

  await execute(
    `INSERT INTO global_service_stats (service_id, booking_count, last_booked_at)
     VALUES (?, 1, NOW())
     ON DUPLICATE KEY UPDATE
       booking_count = booking_count + 1,
       last_booked_at = NOW()`,
    [serviceId]
  );

  await execute(
    `UPDATE client_reco_profiles
     SET last_activity_at = NOW()
     WHERE client_id = ?`,
    [clientId]
  );
};

module.exports = {
  ensureClientRecommendationProfile,
  trackClientLogin,
  trackServiceUsage
};
