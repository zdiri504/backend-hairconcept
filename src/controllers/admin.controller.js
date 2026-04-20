const adminService = require('../services/admin.service');

const getDashboardStats = async (req, res, next) => {
  try {
    const data = await adminService.getDashboardStats();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getRevenueSeries = async (req, res, next) => {
  try {
    const data = await adminService.getRevenueSeries();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getAppointments = async (req, res, next) => {
  try {
    const data = await adminService.getAppointments();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const data = await adminService.updateAppointmentStatus(Number(req.params.id), req.body.status);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getBlockedSlots = async (req, res, next) => {
  try {
    const data = await adminService.getBlockedSlots();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const createBlockedSlot = async (req, res, next) => {
  try {
    const data = await adminService.createBlockedSlot(req.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getServices = async (req, res, next) => {
  try {
    const data = await adminService.getServices();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const createService = async (req, res, next) => {
  try {
    const data = await adminService.createService(req.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const updateService = async (req, res, next) => {
  try {
    const data = await adminService.updateService(req.body);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const deleteService = async (req, res, next) => {
  try {
    const data = await adminService.deleteService(Number(req.params.id));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const data = await adminService.getProducts();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const data = await adminService.createProduct(req.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const data = await adminService.updateProduct(req.body);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const data = await adminService.deleteProduct(Number(req.params.id));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getPromotions = async (req, res, next) => {
  try {
    const data = await adminService.getPromotions();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const createPromotion = async (req, res, next) => {
  try {
    const data = await adminService.createPromotion(req.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const updatePromotion = async (req, res, next) => {
  try {
    const data = await adminService.updatePromotion(req.body);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const deletePromotion = async (req, res, next) => {
  try {
    const data = await adminService.deletePromotion(Number(req.params.id));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getClients = async (req, res, next) => {
  try {
    const data = await adminService.getClients();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getClientAppointments = async (req, res, next) => {
  try {
    const data = await adminService.getClientAppointments(Number(req.params.id));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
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
