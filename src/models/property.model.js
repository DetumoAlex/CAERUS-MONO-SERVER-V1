const mongoose = require('mongoose');

// Reusable category sub-schema
const CategorySchema = new mongoose.Schema({
  minInvestment: { type: Number, required: true, min: 0 },
  roiPercentage: { type: Number, required: true, min: 0 },
  pricePerUnit: { type: Number, required: true, min: 0 },
}, { _id: false });

const PropertySchema = new mongoose.Schema({
  propertyPictures: [
    {
      url: { type: String, required: true },
      public_id: { type: String, required: true }, // For Cloudinary deletion
    }
  ],
  propertyName: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  aboutProperty: { type: String, trim: true }, // e.g., "12 bedrooms, mall, parking lot"
  propertyType: { type: String, trim: true }, // e.g., "bungalow", "semi detached"
  minAmountPerUnit: { type: Number, required: true, min: 0 },
  maxAmountPerUnit: { type: Number, required: true, min: 0 },
  profitability: { type: Number, required: true, min: 0 }, // % profitability
  totalPrice: { type: Number, required: true, min: 0 },
  unitsAvailable: { type: Number, required: true, min: 1 },
  yearlyReturn: { type: Number, required: true, min: 0 }, // ROI in %
  performanceTrend: {
    type: [Number],
    default: [],
    validate: {
      validator: arr => arr.every(num => num >= 0),
      message: "Performance trend values must be non-negative numbers"
    }
  },
  categoryDetails: {
    gold: { type: CategorySchema, required: true },
    platinum: { type: CategorySchema, required: true },
    diamond: { type: CategorySchema, required: true },
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'vested'],
    default: 'active'
  },
  isPublished: { type: Boolean, default: true },
  // createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

module.exports = mongoose.model('Property', PropertySchema);
