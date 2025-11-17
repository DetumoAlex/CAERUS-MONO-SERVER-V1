const Joi = require('joi');

// Blog creation validation schema with enhanced content management
const createBlogSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Title must be at least 3 characters long',
      'string.max': 'Title cannot exceed 200 characters',
      'any.required': 'Title is required'
    }),

  content: Joi.string()
    .min(10)
    .required()
    .messages({
      'string.min': 'Content must be at least 10 characters long',
      'any.required': 'Content is required'
    }),

  excerpt: Joi.string()
    .max(300)
    .optional()
    .messages({
      'string.max': 'Excerpt cannot exceed 300 characters'
    }),

  // SEO fields
  metaDescription: Joi.string()
    .max(160)
    .trim()
    .optional()
    .messages({
      'string.max': 'Meta description cannot exceed 160 characters'
    }),

  metaKeywords: Joi.array()
    .items(Joi.string().trim().max(50))
    .max(10)
    .optional()
    .default([]),

  // Featured image metadata
  featuredImageAlt: Joi.string()
    .max(125)
    .optional()
    .default(''),

  featuredImageCaption: Joi.string()
    .max(200)
    .optional()
    .default(''),

  // Image metadata arrays
  imageAlts: Joi.array()
    .items(Joi.string().max(125))
    .optional()
    .default([]),

  imageCaptions: Joi.array()
    .items(Joi.string().max(200))
    .optional()
    .default([]),

  author: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Author name must be at least 2 characters long',
      'string.max': 'Author name cannot exceed 100 characters',
      'any.required': 'Author is required'
    }),

  tags: Joi.alternatives()
    .try(
      Joi.array().items(
        Joi.string()
          .trim()
          .min(1)
          .max(50)
          .pattern(/^[a-zA-Z0-9\s\-_]+$/)
      ),
      Joi.string().trim() // Accept comma-separated string
    )
    .optional()
    .default([]),

  // Publishing options
  isPublished: Joi.boolean()
    .default(false),

  scheduledFor: Joi.date()
    .min('now')
    .optional()
    .messages({
      'date.min': 'Scheduled date must be in the future'
    }),

  // Status override (optional, will be calculated if not provided)
  status: Joi.string()
    .valid('draft', 'published', 'scheduled', 'archived')
    .optional(),

}).options({ stripUnknown: true });

// Blog update validation schema with enhanced fields
const updateBlogSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Title must be at least 3 characters long',
      'string.max': 'Title cannot exceed 200 characters'
    }),

  content: Joi.string()
    .min(10)
    .optional()
    .messages({
      'string.min': 'Content must be at least 10 characters long'
    }),

  excerpt: Joi.string()
    .max(300)
    .optional()
    .messages({
      'string.max': 'Excerpt cannot exceed 300 characters'
    }),

  // SEO fields
  metaDescription: Joi.string()
    .max(160)
    .trim()
    .optional()
    .messages({
      'string.max': 'Meta description cannot exceed 160 characters'
    }),

  metaKeywords: Joi.array()
    .items(Joi.string().trim().max(50))
    .max(10)
    .optional(),

  // Featured image metadata
  featuredImageAlt: Joi.string()
    .max(125)
    .optional(),

  featuredImageCaption: Joi.string()
    .max(200)
    .optional(),

  // Image metadata arrays
  imageAlts: Joi.array()
    .items(Joi.string().max(125))
    .optional(),

  imageCaptions: Joi.array()
    .items(Joi.string().max(200))
    .optional(),

  author: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Author name must be at least 2 characters long',
      'string.max': 'Author name cannot exceed 100 characters'
    }),

  tags: Joi.alternatives()
    .try(
      Joi.array().items(
        Joi.string()
          .trim()
          .min(1)
          .max(50)
          .pattern(/^[a-zA-Z0-9\s\-_]+$/)
      ),
      Joi.string().trim()
    )
    .optional(),

  // Publishing options
  isPublished: Joi.boolean()
    .optional(),

  scheduledFor: Joi.date()
    .min('now')
    .optional()
    .allow(null)
    .messages({
      'date.min': 'Scheduled date must be in the future'
    }),

  status: Joi.string()
    .valid('draft', 'published', 'scheduled', 'archived')
    .optional(),

}).options({ stripUnknown: true });

// Enhanced query parameters validation
const getBlogsQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10),

  search: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  tags: Joi.alternatives()
    .try(
      Joi.string().trim(),
      Joi.array().items(Joi.string().trim())
    )
    .optional(),

  author: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  published: Joi.string()
    .valid('true', 'false')
    .optional(),

  status: Joi.string()
    .valid('draft', 'published', 'scheduled', 'archived')
    .optional(),

  sortBy: Joi.string()
    .valid('createdAt', 'updatedAt', 'publishedAt', 'title', 'author', 'viewCount', 'readingTime')
    .default('createdAt'),

  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('desc'),

  // Date range filters
  publishedAfter: Joi.date()
    .optional(),

  publishedBefore: Joi.date()
    .optional(),

  // Reading time filter
  minReadingTime: Joi.number()
    .integer()
    .min(1)
    .optional(),

  maxReadingTime: Joi.number()
    .integer()
    .min(1)
    .optional(),

}).options({ stripUnknown: true });

// Schedule blog validation
const scheduleBlogSchema = Joi.object({
  scheduledFor: Joi.date()
    .min('now')
    .required()
    .messages({
      'date.min': 'Scheduled date must be in the future',
      'any.required': 'Scheduled date is required'
    }),
}).options({ stripUnknown: true });

// Middleware to validate query parameters
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query);
    if (error) {
      return res.status(400).json({ 
        message: 'Invalid query parameters', 
        errors: error.details.map(detail => detail.message) 
      });
    }
    req.query = value; // Replace with validated and sanitized values
    next();
  };
};

module.exports = {
  createBlogSchema,
  updateBlogSchema,
  getBlogsQuerySchema,
  scheduleBlogSchema,
  validateQuery,
};