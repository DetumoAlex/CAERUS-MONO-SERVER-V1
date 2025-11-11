const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    orderId: { type: String },
    reference: { type: String, required: true, unique: true },
    amount: { type: Number, required: true },
    // status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    // Payment lifecycle
    status: {
      type: String,
      enum: ["pending", "initiated", "confirmed", "failed"],
      default: "pending",
    },
    paymentRef: { type: String },
    paymentConfirmedAt: { type: Date },
    channel: { type: String },
    provider: { type: String, default: "paystack" },
    metadata: { type: Object },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
