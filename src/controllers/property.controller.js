// controllers/property.controller.js
const propertyService = require("../services/property.service");
const { uploadImagesToCloudinary, deleteImagesFromCloudinary } = require("../utils/cloudinary");
const asyncHandler = require("../middlewares/asyncHandler");

/**
 * @desc Create a new property
 * @route POST /api/properties
 * @access Private (Admin)
 */
const createProperty = asyncHandler(async (req, res) => {
  const {
    propertyName,
    location,
    propertyType,
    aboutProperty,
    minAmountPerUnit,
    maxAmountPerUnit,
    profitability,
    totalPrice,
    unitsAvailable,
    yearlyReturn,
    performanceTrend,
    categoryDetails,
    status,
  } = req.body;

   const createdBy = req.user._id;

  // Upload property pictures if provided
  let propertyPictures = [];
  if (req.files && req.files.length > 0) {
    propertyPictures = await uploadImagesToCloudinary(req.files, "properties");
  }

  const property = await propertyService.createProperty({
    propertyName,
    location,
    propertyType,
    aboutProperty,
    minAmountPerUnit,
    maxAmountPerUnit,
    profitability,
    totalPrice,
    unitsAvailable,
    yearlyReturn,
    performanceTrend,
    categoryDetails,
    status,
    createdBy,
    propertyPictures,
  });

  res.status(201).json({
    success: true,
    message: "Property created successfully",
    data: property,
  });
});
/**
 * @desc Quick create property (simplified for admin)
 * @route POST /api/properties/quick-create
 * @access Admin only
 */
const quickCreateProperty = asyncHandler(async (req, res) => {
  const {
    propertyName,
    location,
    propertyType,
    aboutProperty,
    totalPrice,
    unitsAvailable,
    profitability, // e.g., 8.5 means 8.5% ROI
    
    // Category pricing
    goldPricePerUnit,
    platinumPricePerUnit,
    diamondPricePerUnit,
  } = req.body;

  // Validation
  if (!propertyName || !location || !totalPrice || !unitsAvailable || !profitability) {
    return res.status(400).json({
      success: false,
      message: "propertyName, location, totalPrice, unitsAvailable, and profitability are required"
    });
  }

  if (!goldPricePerUnit && !platinumPricePerUnit && !diamondPricePerUnit) {
    return res.status(400).json({
      success: false,
      message: "At least one category price (gold/platinum/diamond) is required"
    });
  }

  // Build categoryDetails
  const categoryDetails = {};
  
  if (goldPricePerUnit) {
    categoryDetails.gold = {
      pricePerUnit: goldPricePerUnit,
      minInvestment: goldPricePerUnit,
      roiPercentage: profitability
    };
  }
  
  if (platinumPricePerUnit) {
    categoryDetails.platinum = {
      pricePerUnit: platinumPricePerUnit,
      minInvestment: platinumPricePerUnit,
      roiPercentage: profitability
    };
  }
  
  if (diamondPricePerUnit) {
    categoryDetails.diamond = {
      pricePerUnit: diamondPricePerUnit,
      minInvestment: diamondPricePerUnit,
      roiPercentage: profitability
    };
  }

  // Calculate min/max from category prices
  const prices = [goldPricePerUnit, platinumPricePerUnit, diamondPricePerUnit].filter(Boolean);
  const minAmountPerUnit = Math.min(...prices);
  const maxAmountPerUnit = Math.max(...prices);

  // Calculate yearly return
  const yearlyReturn = profitability;

  // Upload images
  let propertyPictures = [];
  if (req.files && req.files.length > 0) {
    propertyPictures = await uploadImagesToCloudinary(req.files, "properties");
  }

  // Create property
  const property = await propertyService.createProperty({
    propertyName,
    location,
    propertyType: propertyType || "Residential",
    aboutProperty: aboutProperty || "",
    minAmountPerUnit,
    maxAmountPerUnit,
    profitability,
    totalPrice,
    unitsAvailable,
    yearlyReturn,
    performanceTrend: [], // Can be added later
    categoryDetails,
    status: "active",
    createdBy: req.user._id,
    propertyPictures,
    isPublished: true,
  });

  res.status(201).json({
    success: true,
    message: "Property created successfully and is now available for users to invest",
    data: property,
  });
});
/**
 * @desc Get all properties
 * @route GET /api/properties
 * @access Public
 */
const getAllProperties = asyncHandler(async (req, res) => {
  const filters = {
    status: req.query.status,
    location: req.query.location,
    propertyType: req.query.propertyType,
  };

  const options = {
    page: req.query.page || 1,
    limit: req.query.limit || 10,
    sort: req.query.sort || "-createdAt",
  };

  const result = await propertyService.getAllProperties(filters, options);

  res.json({
    success: true,
    message: "Properties fetched successfully",
    ...result,
  });
});

/**
 * @desc Get single property by ID
 * @route GET /api/properties/:id
 * @access Public
 */
const getPropertyById = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyById(req.params.id);
  if (!property) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  res.json({
    success: true,
    message: "Property fetched successfully",
    data: property,
  });
});

/**
 * @desc Update a property
 * @route PUT /api/properties/:id
 * @access Private (Admin)
 */
const updateProperty = asyncHandler(async (req, res) => {
  let updates = { ...req.body };

  // Handle new image uploads
  if (req.files && req.files.length > 0) {
    const property = await propertyService.getPropertyById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: "Property not found" });
    }

    // Delete old images from Cloudinary
    if (property.propertyPictures && property.propertyPictures.length > 0) {
      await deleteImagesFromCloudinary(property.propertyPictures);
    }

    // Upload new images
    updates.propertyPictures = await uploadImagesToCloudinary(req.files, "properties");
  }

  const updatedProperty = await propertyService.updateProperty(req.params.id, updates);

  if (!updatedProperty) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  res.json({
    success: true,
    message: "Property updated successfully",
    data: updatedProperty,
  });
});

/**
 * @desc Update property status
 * @route PATCH /api/properties/:id/status
 * @access Private (Admin)
 */
const updatePropertyStatus = asyncHandler(async (req, res) => {
  const updatedProperty = await propertyService.updatePropertyStatus(req.params.id, req.body.status);

  if (!updatedProperty) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  res.json({
    success: true,
    message: "Property status updated successfully",
    data: updatedProperty,
  });
});

/**
 * @desc Delete property
 * @route DELETE /api/properties/:id
 * @access Private (Admin)
 */
const deleteProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyById(req.params.id);

  if (!property) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  // Delete images from Cloudinary
  if (property.propertyPictures && property.propertyPictures.length > 0) {
    await deleteImagesFromCloudinary(property.propertyPictures);
  }

  await propertyService.deleteProperty(req.params.id);

  res.json({
    success: true,
    message: "Property deleted successfully",
  });
});


module.exports = {
  createProperty,
  quickCreateProperty,
  getAllProperties,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
};