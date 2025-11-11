// services/paystack.service.js
const axios = require('axios');
require('dotenv').config();
console.log('Paystack key prefix:', process.env.PAYSTACK_SECRET_KEY?.slice(0, 5));

// Common headers for Paystack requests
const headers = {
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  'Content-Type': 'application/json',
};

/**
 * Initialize a Paystack transaction
 * @param {Object} params - Payment initialization data
 * @param {string} params.email - Customer's email
 * @param {number} params.amount - Amount in Naira (converted internally to kobo)
 * @param {Object} [params.metadata] - Additional metadata (optional)
 * @returns {Promise<Object>} Paystack API response
 */
exports.initializePayment = async ({ email, amount, metadata = {} }) => {
  try {
    const payload = {
      email,
      amount: Math.round(amount * 100), // Paystack expects amount in kobo
      metadata, // Stores extra info for Paystack dashboard & webhook events
    };

    console.log('Paystack key loaded in transaction-service:', process.env.PAYSTACK_SECRET_KEY);

    const response = await axios.post(
      `${process.env.PAYSTACK_BASE_URL}/transaction/initialize`,
      payload,
      { headers }
    );

    return response.data; // Contains authorization_url, access_code, reference
  } catch (err) {
    console.error('Error initializing Paystack payment:', err.response?.data || err.message);
    throw new Error(err.response?.data?.message || 'Payment initialization failed');
  }
};

/**
 * Verify a Paystack transaction
 * @param {string} reference - Paystack transaction reference
 * @returns {Promise<Object>} Paystack API response
 */
exports.verifyPayment = async (reference) => {
  try {
    const response = await axios.get(
      `${process.env.PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
      { headers }
    );

    return response.data; // Contains status, amount, customer, metadata, etc.
  } catch (err) {
    console.error('Error verifying Paystack payment:', err.response?.data || err.message);
    throw new Error(err.response?.data?.message || 'Payment verification failed');
  }
};
