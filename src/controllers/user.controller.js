const userService = require('../services/user.service');

const getMyProfile = async (req, res, next) => {
  try {
    const profile = await userService.getMyProfile(req.user);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    return next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const profile = await userService.updateMyProfile(req.user, req.body);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile
};
