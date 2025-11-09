
const mongoose = require('mongoose');

const InvestmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  investmentPropertyId: { type: mongoose.Schema.Types.ObjectId, ref: "InvestmentProperty", required: true, index: true },
  category: { type: String, enum: ['gold', 'platinum', 'diamond'], required: true },
  amountInvested: { type: Number, required: true },
  unitsBought: { type: Number, required: true },
  pricePerUnit: { type: Number, required: true },
  yearlyReturns: { type: Number, required: true },
  monthlyReturns: { type: Number, required: true },
  expectedYearlyReturn: { type: Number, required: true },
  roi: { type: Number, default: 0 },

  // Business lifecycle
  status: { type: String, enum: ['active', 'completed', 'vested', 'pending'], default: 'pending' },

  // Payment lifecycle
  paymentStatus: { type: String, enum: ['pending', 'initiated', 'confirmed', 'failed'], default: 'pending' },
  paymentRef: { type: String }, 
  paymentConfirmedAt: { type: Date },

  // Investment timeline
  startDate: { type: Date, default: Date.now },
  maturityDate: { type: Date, default: () => new Date(new Date().setFullYear(new Date().getFullYear() + 1)) },
  vestedDate: { type: Date },
  activatedAt: { type: Date },

  // Other details
  withdrawalBank: { type: mongoose.Schema.Types.ObjectId, ref: 'bankDetails' },
  isRolledOver: { type: Boolean, default: false },
  certificateUrl: { type: String },

}, { timestamps: true });

module.exports = mongoose.model('Investment', InvestmentSchema);
