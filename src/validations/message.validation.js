const Joi = require("joi");

const sendMessageSchema = Joi.object({
  receiverId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "Invalid receiver ID format",
      "any.required": "Receiver ID is required",
    }),
  content: Joi.string().trim().min(1).max(2000).required().messages({
    "string.min": "Message content cannot be empty",
    "string.max": "Message cannot exceed 2000 characters",
    "any.required": "Message content is required",
  }),
  messageType: Joi.string()
    .valid("text", "image", "file", "system")
    .default("text"),
  metadata: Joi.object().default({}),
});

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: error.details.map((detail) => detail.message),
    });
  }
  next();
};

module.exports = {
  validateSendMessage: validate(sendMessageSchema),
};
