const { verifyToken } = require('../utils/jwt');

const optionalAuthMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    req.user = verifyToken(token);
  } catch {
    req.user = undefined;
  }

  return next();
};

module.exports = optionalAuthMiddleware;
