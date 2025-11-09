const Joi = require('joi');

/**
 * Joi schema for creating a new investment
 */
const createInvestmentSchema = Joi.object({
  // userId: Joi.string().required(),
  propertyId: Joi.string().required(),
  amount: Joi.number().positive().required(),
  plan: Joi.string().valid('monthly', 'quarterly', 'annually').required(),
  category: Joi.string().valid('gold', 'platinum', 'diamond').required(),
  duration: Joi.number().integer().min(1).max(60).required(), // Duration in months
  unitBought: Joi.number().positive().required(),
});

/**
 * Joi schema for withdrawing from an investment
 */
const withdrawSchema = Joi.object({
  investmentId: Joi.string().required(),
  amount: Joi.number().positive().required(),
});

/**
 * Joi schema for rollover requests
 */
const rolloverSchema = Joi.object({
  investmentId: Joi.string().required(),
  newPlan: Joi.string().valid('monthly', 'quarterly', 'annually').required(),
});

/**
 * Joi schema for updating an investment
 */
const updateInvestmentSchema = Joi.object({
  investmentId: Joi.string().required(),
  amount: Joi.number().positive().optional(),
  plan: Joi.string().valid('monthly', 'quarterly', 'annually').optional(),
});

module.exports = {
  createInvestmentSchema,
  withdrawSchema,
  rolloverSchema,
  updateInvestmentSchema,
};