const express = require("express");
const router = express.Router();

// const validate = require('../middlewares/validate');
const {
  authMiddleware,
  authorizeAdmin,
} = require("../middlewares/auth.middleware");
const investmentController = require("../controllers/investment.controller");
// const {
//   createInvestmentSchema,
//   withdrawalSchema,
//   rolloverSchema,
// } = require('../validations/investment.validation');

router.get("/test", (req, res) => {
  res.json({
    message: "✅ Investment service is alive",
    userId: req.headers["x-user-id"] || null,
    email: req.headers["x-user-email"] || null,
  });
});

// Create new investment
router.post("/start", authMiddleware, investmentController.startInvestment);
// Admin - Get all investments
router.get("/", authMiddleware, authorizeAdmin, investmentController.getAllInvestments);

// User - Get my investments
router.get("/:id", authMiddleware, investmentController.getUserInvestments);

// Get single investment
router.get("/:id", authMiddleware, investmentController.getSingleInvestment);

// Admin - Update investment status
router.patch(
  "/:id/status",
  authMiddleware,
  authorizeAdmin,
  investmentController.updateInvestmentStatus
);

router.post(
  "/update-payment-status",
  authMiddleware,
  investmentController.paymentStatusUpdate
);

router.post('/verify-investment', authMiddleware, investmentController.verifyInvestment);

router.post(
  "/:investmentId/activate/",
  authMiddleware,
  authorizeAdmin,
  investmentController.activateInvestment
);
// // Get all investments (with optional filtering)
// router.get('/', getAllInvestments);

// // Get a single investment by ID
// router.get('/:id', getInvestmentById);

// // Withdraw from an investment
// router.post('/:id/withdraw', validate(withdrawalSchema), withdrawInvestment);

// // Rollover investment
// router.post('/:id/rollover', validate(rolloverSchema), rolloverInvestment);

// router.post('/:id/vest', vestInvestment);

// router.post('/:id/certificate', regenerateCertificate);

module.exports = router;
