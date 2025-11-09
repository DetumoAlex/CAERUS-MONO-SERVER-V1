// middlewares/validate.js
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
