const Joi = require('joi');

// Validation schema for creating appointments
const createAppointmentSchema = {
  body: Joi.object({
    fullname: Joi.string()
      .min(2)
      .max(100)
      .trim()
      .required()
      .messages({
        'string.min': 'Full name must be at least 2 characters long',
        'string.max': 'Full name cannot exceed 100 characters',
        'any.required': 'Full name is required'
      }),

    email: Joi.string()
      .email()
      .trim()
      .lowercase()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),

    phone: Joi.string()
      .pattern(/^\+?[\d\s\-\(\)]{10,}$/)
      .required()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number with at least 10 digits',
        'any.required': 'Phone number is required'
      }),

    date: Joi.date()
      .iso()
      .min('now')
      .required()
      .messages({
        'date.min': 'Appointment date cannot be in the past',
        'any.required': 'Appointment date is required'
      }),

    time: Joi.string()
      .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .required()
      .messages({
        'string.pattern.base': 'Time must be in HH:MM format (24-hour)',
        'any.required': 'Appointment time is required'
      }),

    appointmentType: Joi.string()
      .valid('property_viewing', 'consultation', 'document_signing', 'evaluation')
      .default('consultation'),

    propertyType: Joi.string()
      .valid('residential', 'commercial', 'land', 'rental', 'consultation')
      .default('consultation'),

    notes: Joi.string()
      .max(500)
      .trim()
      .allow('')
      .messages({
        'string.max': 'Notes cannot exceed 500 characters'
      })
  })
};

// Validation schema for updating appointments
const updateAppointmentSchema = {
  body: Joi.object({
    fullname: Joi.string()
      .min(2)
      .max(100)
      .trim()
      .messages({
        'string.min': 'Full name must be at least 2 characters long',
        'string.max': 'Full name cannot exceed 100 characters'
      }),

    email: Joi.string()
      .email()
      .trim()
      .lowercase()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),

    phone: Joi.string()
      .pattern(/^\+?[\d\s\-\(\)]{10,}$/)
      .messages({
        'string.pattern.base': 'Please provide a valid phone number with at least 10 digits'
      }),

    date: Joi.date()
      .iso()
      .min('now')
      .messages({
        'date.min': 'Appointment date cannot be in the past'
      }),

    time: Joi.string()
      .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .messages({
        'string.pattern.base': 'Time must be in HH:MM format (24-hour)'
      }),

    status: Joi.string()
      .valid('pending', 'confirmed', 'cancelled', 'completed')
      .messages({
        'any.only': 'Status must be one of: pending, confirmed, cancelled, completed'
      }),

    appointmentType: Joi.string()
      .valid('property_viewing', 'consultation', 'document_signing', 'evaluation'),

    propertyType: Joi.string()
      .valid('residential', 'commercial', 'land', 'rental', 'consultation'),

    notes: Joi.string()
      .max(500)
      .trim()
      .allow('')
      .messages({
        'string.max': 'Notes cannot exceed 500 characters'
      })
  }).min(1) // At least one field must be provided for update
};

// Query validation for filtering appointments
const getAppointmentsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    status: Joi.string().valid('pending', 'confirmed', 'cancelled', 'completed'),
    date: Joi.date().iso(),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso().when('startDate', {
      is: Joi.exist(),
      then: Joi.date().min(Joi.ref('startDate')),
      otherwise: Joi.forbidden()
    }),
    sortBy: Joi.string().valid('createdAt', 'date', 'time', 'fullname').default('createdAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
    appointmentType: Joi.string().valid('property_viewing', 'consultation', 'document_signing', 'evaluation'),
    propertyType: Joi.string().valid('residential', 'commercial', 'land', 'rental', 'consultation')
  })
};

module.exports = {
  createAppointmentSchema,
  updateAppointmentSchema,
  getAppointmentsQuerySchema
};
