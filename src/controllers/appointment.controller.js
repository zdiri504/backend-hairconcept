const appointmentService = require('../services/appointment.service');

const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getAllAppointments();
    return res.status(200).json({ success: true, data: appointments });
  } catch (error) {
    return next(error);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAppointmentById(Number(req.params.id));
    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    return next(error);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.createAppointment({
      clientName: req.body.clientName || req.body.client_name,
      serviceId: req.body.serviceId || req.body.service_id,
      date: req.body.date || (req.body.appointment_date || '').slice(0, 10),
      slot: req.body.slot,
      barberId: req.body.barberId || req.body.barber_id,
      note: req.body.note || req.body.notes,
      user: req.user
    });
    return res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    return next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const slots = await appointmentService.getAvailableSlots(req.query.date);
    return res.status(200).json({ success: true, data: slots });
  } catch (error) {
    return next(error);
  }
};

const getAppointmentHistory = async (req, res, next) => {
  try {
    const history = await appointmentService.getAppointmentHistory(req.user);
    return res.status(200).json({ success: true, data: history });
  } catch (error) {
    return next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await appointmentService.updateAppointmentStatus(
      Number(req.params.id),
      req.body.status
    );
    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    return next(error);
  }
};

const deleteAppointment = async (req, res, next) => {
  try {
    await appointmentService.deleteAppointment(Number(req.params.id));
    return res.status(200).json({ success: true, message: 'Appointment deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const result = await appointmentService.cancelAppointment(Number(req.params.id), req.user);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  getAvailableSlots,
  getAppointmentHistory,
  updateAppointmentStatus,
  cancelAppointment,
  deleteAppointment
};
