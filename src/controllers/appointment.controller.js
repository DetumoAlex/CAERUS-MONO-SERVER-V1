const Appointment = require('../models/appointment.model');
const {
  addEventToGoogleCalendar,
  deleteEventFromGoogleCalendar,
  updateEventInGoogleCalendar,
} = require('../services/googleCalender.service');

/**
 * Validate appointment data
 */
const validateAppointmentData = (data, isUpdate = false) => {
  const { fullname, email, phone, date, time, appointmentType, propertyType, notes } = data;
  const errors = [];

  // ✅ For updates, only validate fields that are provided
  if (!isUpdate || fullname !== undefined) {
    if (!fullname || fullname.trim().length < 2) {
      errors.push('Full name is required and must be at least 2 characters');
    }
    if (fullname && fullname.trim().length > 100) {
      errors.push('Full name cannot exceed 100 characters');
    }
  }

  if (!isUpdate || email !== undefined) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('Valid email address is required');
    }
  }

  if (!isUpdate || phone !== undefined) {
    const cleanPhone = phone ? phone.replace(/\s/g, '') : '';
    if (!phone || !/^\+?[\d\s\-\(\)]{10,}$/.test(cleanPhone)) {
      errors.push('Valid phone number is required (minimum 10 digits)');
    }
  }

  if (!isUpdate || date !== undefined) {
    if (!date || isNaN(new Date(date))) {
      errors.push('Valid date is required');
    }
  }

  if (!isUpdate || time !== undefined) {
    if (!time || !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
      errors.push('Valid time is required (HH:MM format)');
    }
  }

  // ✅ Validate optional fields if provided
  if (appointmentType !== undefined) {
    const validAppointmentTypes = ['property_viewing', 'consultation', 'document_signing', 'evaluation'];
    if (!validAppointmentTypes.includes(appointmentType)) {
      errors.push(`Appointment type must be one of: ${validAppointmentTypes.join(', ')}`);
    }
  }

  if (propertyType !== undefined) {
    const validPropertyTypes = ['residential', 'commercial', 'land', 'rental', 'consultation'];
    if (!validPropertyTypes.includes(propertyType)) {
      errors.push(`Property type must be one of: ${validPropertyTypes.join(', ')}`);
    }
  }

  if (notes !== undefined && notes.length > 500) {
    errors.push('Notes cannot exceed 500 characters');
  }

  // ✅ Check if appointment is in the future (FIXED timezone handling)
  if (date && time) {
    const dateString = typeof date === 'string' ? date : date.toISOString().split('T')[0];
    const [hours, minutes] = time.split(':');
    
    // Construct proper datetime in local timezone
    const appointmentDateTime = new Date(`${dateString}T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:00`);
    const now = new Date();
    
    if (appointmentDateTime <= now) {
      errors.push('Appointment must be scheduled for a future date and time');
    }
  }

  return errors;
};

/**
 * Create a new appointment
 * @route POST /api/appointments
 */
const createAppointment = async (req, res) => {
  try {
    const { 
      fullname, 
      email, 
      phone, 
      date, 
      time,
      appointmentType,  // ✅ ADD
      propertyType,     // ✅ ADD
      notes             // ✅ ADD
    } = req.body;

    // Validate input data
    const validationErrors = validateAppointmentData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    // Check for existing appointment at the same date/time
    const existingAppointment = await Appointment.findOne({
      date,
      time,
      status: { $ne: 'cancelled' }
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'Time slot already booked. Please choose another time.'
      });
    }

    // ✅ Add event to Google Calendar with all data
    const calendarEvent = await addEventToGoogleCalendar({ 
      fullname, 
      email, 
      phone, 
      date, 
      time,
      appointmentType: appointmentType || 'consultation'  // ✅ Include
    });

    // ✅ Create appointment in database with ALL fields
    const appointment = await Appointment.create({
      fullname: fullname.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      date,
      time,
      appointmentType: appointmentType || 'consultation',  // ✅ ADD
      propertyType: propertyType || 'consultation',        // ✅ ADD
      notes: notes ? notes.trim() : undefined,             // ✅ ADD
      googleEventId: calendarEvent?.id || null,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      appointment: {
        id: appointment._id,
        fullname: appointment.fullname,
        email: appointment.email,
        phone: appointment.phone,
        date: appointment.date,
        time: appointment.time,
        appointmentType: appointment.appointmentType,
        propertyType: appointment.propertyType,
        notes: appointment.notes,
        status: appointment.status,
        createdAt: appointment.createdAt
      }
    });

  } catch (error) {
    console.error('Error creating appointment:', error);

    // If calendar event was created but database failed, try to clean up
    if (error.eventId) {
      try {
        await deleteEventFromGoogleCalendar(error.eventId);
      } catch (cleanupError) {
        console.error('Failed to cleanup calendar event:', cleanupError);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create appointment. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get all appointments with pagination and filtering
 * @route GET /api/appointments
 */
const getAllAppointments = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      date,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = {};
    if (status && ['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      filter.status = status;
    }
    if (date) {
      filter.date = date;
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const appointments = await Appointment.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');

    const total = await Appointment.countDocuments(filter);

    res.json({
      success: true,
      appointments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get appointment by ID
 * @route GET /api/appointments/:id
 */
const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format'
      });
    }

    const appointment = await Appointment.findById(id).select('-__v');
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.json({
      success: true,
      appointment
    });

  } catch (error) {
    console.error('Error fetching appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Update an existing appointment
 * @route PUT /api/appointments/:id
 */
const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      fullname, 
      email, 
      phone, 
      date, 
      time, 
      status,
      appointmentType,
      propertyType,
      notes
    } = req.body;

    // Validate ObjectId format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format'
      });
    }

    // Validate input data
    const validationErrors = validateAppointmentData(req.body, true);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update cancelled appointment'
      });
    }

    // Check for time slot conflict
    if ((date && date !== appointment.date.toISOString().split('T')[0]) || 
        (time && time !== appointment.time)) {
      const conflictingAppointment = await Appointment.findOne({
        _id: { $ne: id },
        date: date || appointment.date,
        time: time || appointment.time,
        status: { $ne: 'cancelled' }
      });

      if (conflictingAppointment) {
        return res.status(409).json({
          success: false,
          message: 'Time slot already booked. Please choose another time.'
        });
      }
    }

    // ✅ Build update object
    const updateFields = {};
    
    if (fullname !== undefined) updateFields.fullname = fullname.trim();
    if (email !== undefined) updateFields.email = email.toLowerCase().trim();
    if (phone !== undefined) updateFields.phone = phone.trim();
    if (date !== undefined) updateFields.date = date;
    if (time !== undefined) updateFields.time = time;
    if (status !== undefined) updateFields.status = status;
    if (appointmentType !== undefined) updateFields.appointmentType = appointmentType;
    if (propertyType !== undefined) updateFields.propertyType = propertyType;
    if (notes !== undefined) updateFields.notes = notes.trim();
    
    updateFields.updatedAt = new Date();

    // ✅ Update Google Calendar with ALL relevant fields
    if (appointment.googleEventId) {
      await updateEventInGoogleCalendar(appointment.googleEventId, {
        fullname: fullname || appointment.fullname,
        email: email || appointment.email,
        phone: phone || appointment.phone,
        date: date || appointment.date,
        time: time || appointment.time,
        appointmentType: appointmentType || appointment.appointmentType  // ✅ NOW INCLUDED
      });
    }

    // Update appointment in database
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      id,
      updateFields,
      { new: true, runValidators: true }
    ).select('-__v');

    res.json({
      success: true,
      message: 'Appointment updated successfully',
      appointment: updatedAppointment
    });

  } catch (error) {
    console.error('Error updating appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Cancel an appointment
 * @route DELETE /api/appointments/:id
 */
const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format'
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check if already cancelled
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled'
      });
    }

    // Remove from Google Calendar if googleEventId exists
    if (appointment.googleEventId) {
      try {
        await deleteEventFromGoogleCalendar(appointment.googleEventId);
      } catch (calendarError) {
        console.warn('Failed to remove from calendar, but proceeding with cancellation:', calendarError);
      }
    }

    // Update status to cancelled
    appointment.status = 'cancelled';
    appointment.cancelledAt = new Date();
    await appointment.save();

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        cancelledAt: appointment.cancelledAt
      }
    });

  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get appointments by date range
 * @route GET /api/appointments/range
 */
const getAppointmentsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    const filter = {
      date: {
        $gte: startDate,
        $lte: endDate
      }
    };

    if (status && ['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .sort({ date: 1, time: 1 })
      .select('-__v');

    res.json({
      success: true,
      appointments,
      count: appointments.length
    });

  } catch (error) {
    console.error('Error fetching appointments by date range:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Confirm an appointment
 * @route PATCH /api/appointments/:id/confirm
 */
const confirmAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format'
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm appointment with status: ${appointment.status}`
      });
    }

    appointment.status = 'confirmed';
    appointment.confirmedAt = new Date();
    await appointment.save();

    res.json({
      success: true,
      message: 'Appointment confirmed successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        confirmedAt: appointment.confirmedAt
      }
    });

  } catch (error) {
    console.error('Error confirming appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to confirm appointment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  createAppointment,
  getAllAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
  getAppointmentsByDateRange,
  confirmAppointment,
};