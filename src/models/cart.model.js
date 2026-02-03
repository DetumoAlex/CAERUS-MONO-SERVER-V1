const mongoose = require('mongoose');

const CartItemSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },
  category: {
    type: String,
    enum: ['gold', 'platinum', 'diamond'],
    required: true,
  },
  units: {
    type: Number,
    required: true,
    min: 1,
  },
  pricePerUnit: {
    type: Number,
    required: true,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
});

const CartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  items: [CartItemSchema],
  totalItems: {
    type: Number,
    default: 0,
  },
  totalAmount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Update totals before saving
CartSchema.pre('save', function(next) {
  this.totalItems = this.items.length;
  this.totalAmount = this.items.reduce((sum, item) => sum + item.totalAmount, 0);
  next();
});

module.exports = mongoose.model('Cart', CartSchema);