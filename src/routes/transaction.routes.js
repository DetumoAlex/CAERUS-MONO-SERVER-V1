const express = require('express');
const router = express.Router();
const controller = require('../controllers/transaction.controller');
router.get('/test', (req, res) => {
  res.json({
    message: '✅ Transaction service is alive',
    userId: req.headers['x-user-id'] || null,
    email: req.headers['x-user-email'] || null,
  });
});

// POST /api/transactions/initiate

// GET /api/transactions/verify/:reference
router.post('/verify/:reference', controller.verifyTransaction);
router.post('/confirm-payment', controller.confirmPayment);


router.get('/user/:userId', controller.getTransactionsByUser);
router.get('/order/:orderId', controller.getTransactionsByOrder);
router.get('/:id', controller.getTransactionById);
router.get('/', controller.getAllTransactions);
router.delete('/:id', controller.deleteTransaction);

// // ✅ Paystack webhook (use raw body parser only here)
// router.post(
//   '/webhook/paystack',
//   express.raw({ type: 'application/json' }), paystackWebhook
                              
// );

module.exports = router;
