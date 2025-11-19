// services/appointment.service.js
const Appointment = require('../models/appointment.model');
const {
  addEventToGoogleCalendar,
  deleteEventFromGoogleCalendar,
  updateEventInGoogleCalendar,
} = require('./googleCalendar.service');

const createAppointment = async (data) => {
  // ✅ Add event with all data
  const event = await addEventToGoogleCalendar({
    fullname: data.fullname,
    email: data.email,
    phone: data.phone,
    date: data.date,
    time: data.time,
    appointmentType: data.appointmentType || 'consultation'
  });
  
  // ✅ Create appointment with all fields
  const appointment = await Appointment.create({
    ...data,  // This spreads all fields including appointmentType, propertyType, notes
    googleEventId: event?.id || null,
  });
  
  return appointment;
};

const getAppointments = async () => {
  return await Appointment.find().sort({ createdAt: -1 });
};

const getAppointmentById = async (id) => {
  return await Appointment.findById(id);
};

const updateAppointment = async (id, updateData) => {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw new Error('Appointment not found');

  if (appointment.googleEventId) {
    await updateEventInGoogleCalendar(appointment.googleEventId, updateData);
  }

  Object.assign(appointment, updateData);
  return await appointment.save();
};

const deleteAppointment = async (id) => {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw new Error('Appointment not found');

  if (appointment.googleEventId) {
    await deleteEventFromGoogleCalendar(appointment.googleEventId);
  }

  return await Appointment.findByIdAndDelete(id);
};

const updateAppointmentStatus = async (id, status) => {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw new Error('Appointment not found');

  appointment.status = status;
  return await appointment.save();
};

module.exports = {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment,
  updateAppointmentStatus,
};
