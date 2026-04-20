const recommendationService = require('../services/recommendation.service');

const getMyRecommendations = async (req, res, next) => {
  try {
    const data = await recommendationService.getRecommendationsForClient(req.user);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyRecommendations
};
