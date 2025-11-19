// // middlewares/validate.js
// const validate = (schema) => {
//   return (req, res, next) => {
//     const { error } = schema.validate(req.body, { abortEarly: false });

//     if (error) {
//       return res.status(400).json({
//         status: 400,
//         message: "Validation error",
//         errors: error.details.map((err) => err.message),
//       });
//     }

//     next();
//   };
// };

// module.exports = validate;
const validate = (schema) => {
  return (req, res, next) => {
    try {
      // Handle different validation targets (body, query, params)
      const validationTarget = schema.body ? 'body' : schema.query ? 'query' : schema.params ? 'params' : 'body';
      const schemaToUse = schema[validationTarget] || schema;
      const dataToValidate = req[validationTarget];

      const { error, value } = schemaToUse.validate(dataToValidate, {
        abortEarly: false, // Show all validation errors
        stripUnknown: true // Remove unknown fields
      });

      if (error) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message,
            value: detail.context.value
          }))
        });
      }

      // Replace the original data with validated data
      req[validationTarget] = value;
      next();

    } catch (err) {
      console.error('Validation middleware error:', err);
      return res.status(500).json({
        success: false,
        message: 'Validation processing error'
      });
    }
  };
};

module.exports = validate;