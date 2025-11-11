const { initializePayment, verifyPayment } = require('../services/paystackService');
const Transaction = require('../models/transaction.model');

/**
 * Create & initialize a new transaction
 */
const createTransaction = async (req, res) => {
  try {
    const { amount, orderId, metadata = {} } = req.body;
    const userId = req.user.id;

    // Auto-attach core info into metadata
    const enrichedMetadata = {
      ...metadata,
      userId,
      orderId,
      email: req.user.email,
    };

    // Initialize Paystack transaction
    const paystackInit = await initializePayment({
      email: req.user.email,
      amount,
      metadata: enrichedMetadata,
    });

    // Store transaction in DB
    const transaction = await Transaction.create({
      userId,
      orderId,
      amount,
      reference: paystackInit.data.reference,
      status: 'pending',
      metadata: enrichedMetadata,
    });

    return res.status(201).json({
      message: 'Transaction initialized',
      transaction,
      paymentLink: paystackInit.data.authorization_url,
    });
  } catch (err) {
    console.error('Error creating transaction:', err);
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Verify transaction status with Paystack
 */
const verifyTransaction = async (req, res) => {
  try {
    const { reference } = req.params;

    const verifyData = await verifyPayment(reference);

    const newStatus = verifyData.data.status === 'success' ? 'success' : 'failed';
    const updateData = {
      status: newStatus,
      channel: verifyData.data.channel,
      metadata: verifyData.data.metadata, // updated metadata from Paystack
    };

    await Transaction.findOneAndUpdate({ reference }, updateData);

    return res.status(200).json({
      message: `Transaction marked as ${newStatus}`,
      data: verifyData.data,
    });
  } catch (err) {
    console.error('Error verifying transaction:', err);
    return res.status(500).json({ message: err.message });
  }
};

// This function marks payment successful
const confirmPayment = async (req, res) => {
  try {
    const { paymentRef, investmentId } = req.body;

    if (!investmentId || !paymentRef) {
    return res.status(400).json({ message: "Missing investmentId or reference" });
  }
    // Find the investment by paymentRef
    const investment = await Investment.findById(investmentId);

    if (!investment) {
      return res.status(404).json({ message: 'Investment not found' });
    }

    if (investment.status === 'active') {
      return res.status(200).json({ message: 'Investment already active' });
    }

    // (Optional) validate amount matches
    //  if (investment.amountInvested !== amount) {
    //   console.warn(`Amount mismatch: expected ${investment.amountInvested}, got ${amount}`);
    //   // Don't fail on mismatch, just log it
    // }

    // Confirm payment
    investment.paymentRef = paymentRef;
    investment.paymentStatus = 'confirmed';
    investment.paymentConfirmedAt = new Date();
    await investment.save();

    console.log(`💰 Payment confirmed for investment ${investmentId}`);
    res.json({ message: "Payment marked as confirmed", investment });
  } catch (err) {
    console.error('Error confirming payment:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Get transactions for a user
 */
const getTransactionsByUser = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.params.userId });
    return res.status(200).json(transactions);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Get transactions for a specific order
 */
const getTransactionsByOrder = async (req, res) => {
  try {
    const transactions = await Transaction.find({ orderId: req.params.orderId });
    return res.status(200).json(transactions);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Get a single transaction by ID
 */
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    return res.status(200).json(transaction);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Get all transactions with optional filters
 */
const getAllTransactions = async (req, res) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.userId) query.userId = req.query.userId;
    if (req.query.orderId) query.orderId = req.query.orderId;

    const transactions = await Transaction.find(query);
    return res.status(200).json(transactions);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Delete a transaction
 */
const deleteTransaction = async (req, res) => {
  try {
    const result = await Transaction.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    return res.status(200).json({ message: 'Transaction deleted' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createTransaction,
  verifyTransaction,
  confirmPayment,
  getTransactionsByUser,
  getTransactionsByOrder,
  getTransactionById,
  getAllTransactions,
  deleteTransaction
};
