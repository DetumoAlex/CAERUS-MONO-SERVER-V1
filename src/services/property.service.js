// services/property.service.js
const Property = require("../models/property.model");

/**
 * Create a new investment property
 * @param {Object} data - property details
 * @returns {Promise<Object>}
 */
exports.createProperty = async (data) => {
  const property = new Property({
    propertyName: data.propertyName,
    location: data.location,
    propertyType: data.propertyType,
    aboutProperty: data.aboutProperty,
    minAmountPerUnit: data.minAmountPerUnit,
    maxAmountPerUnit: data.maxAmountPerUnit,
    profitability: data.profitability, // from monolith
    totalPrice: data.totalPrice,
    unitsAvailable: data.unitsAvailable,
    yearlyReturn: data.yearlyReturn,
    performanceTrend: data.performanceTrend, // from monolith
    categoryDetails: data.categoryDetails,   // from monolith
    status: data.status || "active",
    propertyPictures: data.propertyPictures,
    createdBy: data.createdBy,
  });

  return await property.save();
};

/**
 * Update an existing property by ID
 * @param {String} id - property ID
 * @param {Object} updates - fields to update
 * @returns {Promise<Object|null>}
 */
exports.updateProperty = async (id, updates) => {
  const property = await Property.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true }
  );
  return property;
};

/**
 * Update property status (active, inactive, sold)
 * @param {String} id
 * @param {String} status
 */
exports.updatePropertyStatus = async (id, status) => {
  return await Property.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true }
  );
};

/**
 * Get all properties (with filters & pagination)
 */
exports.getAllProperties = async (filters = {}, options = {}) => {
  const { page = 1, limit = 10, sort = "-createdAt" } = options;
  const query = {};

  if (filters.status) query.status = filters.status;
  if (filters.location) query.location = { $regex: filters.location, $options: "i" };
  if (filters.propertyType) query.propertyType = filters.propertyType;

  const [properties, total] = await Promise.all([
    Property.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit)),
    Property.countDocuments(query),
  ]);

  return {
    data: properties,
    meta: {
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get single property by ID
 */
exports.getPropertyById = async (id) => {
  return await Property.findById(id);
};

/**
 * Delete property by ID
 */
exports.deleteProperty = async (id) => {
  return await Property.findByIdAndDelete(id);
};
