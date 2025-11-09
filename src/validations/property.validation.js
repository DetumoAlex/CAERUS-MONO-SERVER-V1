const Joi = require("joi");

// Category details schema
const categorySchema = Joi.object({
  minInvestment: Joi.number().min(0).required(),
  roiPercentage: Joi.number().min(0).required(),
  pricePerUnit: Joi.number().min(0).required(),
});

exports.createPropertySchema = Joi.object({
  // propertyPictures: Joi.array()
  //   .items(Joi.object({
  //     url: Joi.string().uri().required(),
  //     public_id: Joi.string().required(),
  //   }))
  //   .min(1)
  //   .required(),
  propertyName: Joi.string().trim().required(),
  location: Joi.string().trim().required(),
  aboutProperty: Joi.string().allow(""),
  propertyType: Joi.string().allow(""),
  minAmountPerUnit: Joi.number().min(0).required(),
  maxAmountPerUnit: Joi.number().min(0).required(),
  profitability: Joi.number().min(0).required(),
  totalPrice: Joi.number().min(0).required(),
  unitsAvailable: Joi.number().integer().min(1).required(),
  yearlyReturn: Joi.number().min(0).required(),
  performanceTrend: Joi.array().items(Joi.number().min(0)).optional(),
  categoryDetails: Joi.object({
    gold: categorySchema.required(),
    platinum: categorySchema.required(),
    diamond: categorySchema.required(),
  }).required(),
  status: Joi.string().valid("active", "completed", "vested").optional(),
  isPublished: Joi.boolean().optional(),
  // createdBy: Joi.string().required(),
});

exports.updatePropertySchema = Joi.object({
  propertyPictures: Joi.array().items(Joi.object({
    url: Joi.string().uri().required(),
    public_id: Joi.string().required(),
  })),
  propertyName: Joi.string().trim(),
  location: Joi.string().trim(),
  aboutProperty: Joi.string().allow(""),
  propertyType: Joi.string().allow(""),
  minAmountPerUnit: Joi.number().min(0),
  maxAmountPerUnit: Joi.number().min(0),
  profitability: Joi.number().min(0),
  totalPrice: Joi.number().min(0),
  unitsAvailable: Joi.number().integer().min(1),
  yearlyReturn: Joi.number().min(0),
  performanceTrend: Joi.array().items(Joi.number().min(0)),
  categoryDetails: Joi.object({
    gold: categorySchema,
    platinum: categorySchema,
    diamond: categorySchema,
  }),
  status: Joi.string().valid("active", "completed", "vested"),
  isPublished: Joi.boolean(),
}).min(1);
