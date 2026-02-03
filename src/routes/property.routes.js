const express = require('express');
const router = express.Router();

const {createProperty,
  quickCreateProperty,
  getAllProperties,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty} = require("../controllers/property.controller");
const upload = require("../middlewares/multer");
const validate  = require('../middlewares/validate');
const { createPropertySchema, updatePropertySchema } = require('../validations/property.validation');
const { authMiddleware, authorizeAdmin } = require('../middlewares/auth.middleware');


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

// Admin Routes
// Quick create for admin (simpler interface)
router.post(
  "/quick-create", 
  authMiddleware, 
  authorizeAdmin, 
  upload.array("images", 5),
  validate(createPropertySchema),
  quickCreateProperty
);
router.post("/", authMiddleware, authorizeAdmin, upload.array("images", 5), validate(createPropertySchema), createProperty);
router.put("/:id", authMiddleware, authorizeAdmin, upload.array("images", 5), validate(updatePropertySchema), updateProperty);
router.patch("/:id/status", authMiddleware, authorizeAdmin, updatePropertyStatus);
router.delete("/:id", authMiddleware, authorizeAdmin, deleteProperty);


module.exports = router;
