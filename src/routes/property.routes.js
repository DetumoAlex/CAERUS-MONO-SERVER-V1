const express = require('express');
const router = express.Router();

const {createProperty,
  getAllProperties,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty} = require("../controllers/property.controller");
const upload = require("../middlewares/multer");
const validate  = require('../middlewares/validate');
const { createPropertySchema, updatePropertySchema } = require('../validations/property.validation');
const { authMiddleware, authorizeAdmin } = require('../middlewares/auth.middleware');

// ✅ Test Route with JWT-based headers passed from API Gateway
router.get("/test", (req, res) => {
  const userId = req.headers["x-user-id"];
  const userEmail = req.headers["x-user-email"];

  if (!userId || !userEmail) {
    return res.status(400).json({ message: "Missing user headers" });
  }

  res.status(200).json({
    message: "Property service is working ✅",
    userId,
    userEmail,
  });
});

router.get('/health', (req, res) => {
  res.status(200).json({
    status: '✅ OK',
    message: '🔐 Property Service is healthy and running smoothly!',
    uptime: `${process.uptime().toFixed(0)} seconds`,
    timestamp: new Date().toISOString(),
  });
});
router.get("/", getAllProperties);
router.get("/:id", getPropertyById);


// // All property routes are protected
// router.use(authMiddleware);

// // Create a new property
// router.post('/create', authMiddleware, validate(createPropertySchema), createProperty);
// // Update an existing property
// router.put('/update/:id', authMiddleware, validate(updatePropertySchema), updateProperty);
// // Delete a property
// router.delete('/delete/:id', deleteProperty);

// Admin Routes
router.post("/", authMiddleware, authorizeAdmin, upload.array("images", 5), validate(createPropertySchema), createProperty);
router.put("/:id", authMiddleware, authorizeAdmin, upload.array("images", 5), validate(updatePropertySchema), updateProperty);
router.patch("/:id/status", authMiddleware, authorizeAdmin, updatePropertyStatus);
router.delete("/:id", authMiddleware, authorizeAdmin, deleteProperty);


module.exports = router;
