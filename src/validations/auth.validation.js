const Joi = require("joi");

/**
 * Validation schemas for various auth operations
 */
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    fullName: Joi.string().required(),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  requestOtp: Joi.object({
    email: Joi.string().email().required(),
  }),

  verifyOtp: Joi.object({
    email: Joi.string().email().required(),
    code: Joi.string().length(6).required(),
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),

  resetPassword: Joi.object({
    email: Joi.string().email().required(),
    newPassword: Joi.string().min(6).required(),
  }),

  changePassword: Joi.object({
    email: Joi.string().email().required(),
    oldPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),
};

/**
 * Generic request body validation middleware
 */
// const validate = (schema) => (req, res, next) => {
//   const { error } = schema.validate(req.body);
//   if (error) {
//     return res.status(422).json({
//       message: 'Validation error',
//       details: error.details.map((d) => d.message),
//     });
//   }
//   next();
// };

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });

    if (error) {
      return res.status(400).json({
        status: 400,
        message: "Validation error",
        errors: error.details.map((err) => err.message),
      });
    }

    next();
  };
};

module.exports = validate;

// User validatoins

// Validate updating user profile
const updateProfileSchema = Joi.object({
  fullName: Joi.string().min(2).max(50),
  phone: Joi.string().pattern(/^[0-9]{10,15}$/),
});

// Validate adding a bank
const addBankSchema = Joi.object({
  bankName: Joi.string().required(),
  accountNumber: Joi.string().length(10).required(),
  bankCode: Joi.string().required(),
});

// Validate changing password
const updatePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});

// Validate setting notification preference
const notificationPreferenceSchema = Joi.object({
  notificationPreference: Joi.string().valid("email", "push").required(),
});

module.exports = {
  schemas,
  validate,
  updateProfileSchema,
  addBankSchema,
  updatePasswordSchema,
  notificationPreferenceSchema,
};
