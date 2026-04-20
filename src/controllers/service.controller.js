const serviceService = require('../services/service.service');

const getAllServices = async (req, res, next) => {
  try {
    const services = await serviceService.getAllServices();
    return res.status(200).json({ success: true, data: services });
  } catch (error) {
    return next(error);
  }
};

const getServiceById = async (req, res, next) => {
  try {
    const service = await serviceService.getServiceById(Number(req.params.id));
    return res.status(200).json({ success: true, data: service });
  } catch (error) {
    return next(error);
  }
};

const createService = async (req, res, next) => {
  try {
    const service = await serviceService.createService(req.body);
    return res.status(201).json({ success: true, data: service });
  } catch (error) {
    return next(error);
  }
};

const updateService = async (req, res, next) => {
  try {
    const service = await serviceService.updateService(Number(req.params.id), req.body);
    return res.status(200).json({ success: true, data: service });
  } catch (error) {
    return next(error);
  }
};

const deleteService = async (req, res, next) => {
  try {
    await serviceService.deleteService(Number(req.params.id));
    return res.status(200).json({ success: true, message: 'Service deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService
};
