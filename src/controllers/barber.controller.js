const barberService = require('../services/barber.service');

const getAllBarbers = async (req, res, next) => {
  try {
    const barbers = await barberService.getAllBarbers();
    return res.status(200).json({ success: true, data: barbers });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllBarbers
};
