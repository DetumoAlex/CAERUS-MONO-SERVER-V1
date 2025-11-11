const axios = require('axios');

const baseURL = 'https://api.paystack.co';
const headers = {
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  'Content-Type': 'application/json'
};

exports.initializePayment = async ({ email, amount }) => {
  return axios.post(`${baseURL}/transaction/initialize`, {
    email,
    amount: amount * 100
  }, { headers });
};

exports.verifyPayment = async (reference) => {
  return axios.get(`${baseURL}/transaction/verify/${reference}`, { headers });
};
