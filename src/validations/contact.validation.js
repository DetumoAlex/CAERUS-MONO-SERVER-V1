const Joi = require("joi");

const contactSubmissionSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required().messages({
    "string.min": "First name must be at least 2 characters",
    "any.required": "First name is required",
  }),
  lastName: Joi.string().trim().min(2).max(50).required().messages({
    "string.min": "Last name must be at least 2 characters",
    "any.required": "Last name is required",
  }),
  email: Joi.string().email().required().messages({
    "string.email": "Please provide a valid email address",
    "any.required": "Email is required",
  }),
  phone: Joi.string()
    .pattern(/^[0-9+\-()\s]{7,20}$/)
    .required()
    .messages({
      "string.pattern.base": "Please provide a valid phone number",
      "any.required": "Phone number is required",
    }),
  subject: Joi.string().trim().min(3).max(200).required().messages({
    "string.min": "Subject must be at least 3 characters",
    "any.required": "Subject is required",
  }),
  message: Joi.string().trim().min(10).max(2000).required().messages({
    "string.min": "Message must be at least 10 characters",
    "string.max": "Message cannot exceed 2000 characters",
    "any.required": "Message is required",
  }),
});

const contactUpdateSchema = Joi.object({
  status: Joi.string().valid("pending", "in_progress", "resolved").optional(),
  isResolved: Joi.boolean().optional(),
  isRead: Joi.boolean().optional(),
  adminNotes: Joi.string().max(1000).optional(),
}).min(1);

const contactReplySchema = Joi.object({
  replyMessage: Joi.string().trim().min(5).max(2000).required().messages({
    "string.min": "Reply must be at least 5 characters",
    "string.max": "Reply cannot exceed 2000 characters",
    "any.required": "Reply message is required",
  }),
});

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: error.details.map((detail) => detail.message),
    })
  }
  next();
};

module.exports = {
  validateContactSubmission: validate(contactSubmissionSchema),
  validateContactUpdate: validate(contactUpdateSchema),
  validateContactReply: validate(contactReplySchema),
};
