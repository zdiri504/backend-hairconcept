const passwordResetService = require('../services/passwordReset.service');

const forgotPassword = async (req, res, next) => {
  try {
    const result = await passwordResetService.forgotPassword({
      entity: req.body.accountType === 'admin' ? 'admin' : 'client',
      email: req.body.email,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'] || null
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const result = await passwordResetService.resetPassword({
      entity: req.body.accountType === 'admin' ? 'admin' : 'client',
      token: req.body.token,
      newPassword: req.body.password
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

const forgotPasswordClient = async (req, res, next) => {
  try {
    const result = await passwordResetService.forgotPassword({
      entity: 'client',
      email: req.body.email,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'] || null
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

const resetPasswordClient = async (req, res, next) => {
  try {
    const result = await passwordResetService.resetPassword({
      entity: 'client',
      token: req.params.token,
      newPassword: req.body.password
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

const forgotPasswordAdmin = async (req, res, next) => {
  try {
    const result = await passwordResetService.forgotPasswordAdminOnly({
      email: req.body.email
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

const resetPasswordAdmin = async (req, res, next) => {
  try {
    const result = await passwordResetService.resetPasswordAdminOnly({
      token: req.params.token,
      newPassword: req.body.password
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  forgotPassword,
  resetPassword,
  forgotPasswordClient,
  resetPasswordClient,
  forgotPasswordAdmin,
  resetPasswordAdmin
};
