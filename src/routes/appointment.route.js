// routes/appointment.route.js
const express = require("express");
const router = express.Router();

// Import controllers
const {
  createAppointment,
  getAllAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
  getAppointmentsByDateRange,
  confirmAppointment,
} = require("../controllers/appointment.controller");

// Import middlewares
const { authorizeAdmin, authMiddleware } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate");

// Import validation schemas
const {
  updateAppointmentSchema,
  createAppointmentSchema,
} = require("../validations/appointment.validation");

// Test route
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "✅ Cearus Appointment service is alive",
    service: "appointments",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    headers: {
      userId: req.headers["x-user-id"] || null,
      userEmail: req.headers["x-user-email"] || null,
      userRole: req.headers["x-user-role"] || null,
    },
  });
});

// Public routes (no auth required)
router.post("/", validate(createAppointmentSchema), createAppointment); // Anyone can create appointments

// Protected routes (authentication required)
router.use(authMiddleware); // Apply auth middleware to all routes below

// User routes (authenticated users can access their own data)
router.get("/my-appointments", getAllAppointments); // Users see their own appointments
router.get("/:id", getAppointmentById); // Users can view specific appointment

// Admin-only routes
router.get("/", authorizeAdmin, getAllAppointments); // Admin sees all appointments

router.get("/range", authorizeAdmin, getAppointmentsByDateRange); // Admin can query by date range

router.put("/:id", validate(updateAppointmentSchema), updateAppointment); // Users can update their own, admins can update any

router.patch("/:id/confirm", authorizeAdmin, confirmAppointment); // Only admins can confirm appointments
router.delete("/:id", cancelAppointment); // Users can cancel their own, admins can cancel any

// Additional useful routes
router.get("/date/:date/availability", async (req, res) => {
  try {
    const { date } = req.params;
    
    // ✅ Validate date format
    const inputDate = new Date(date);
    if (isNaN(inputDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Please provide a valid date (YYYY-MM-DD).",
      });
    }
    
    // ✅ Validate date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of today
    inputDate.setHours(0, 0, 0, 0); // Reset input to start of day
    
    if (inputDate < today) {
      return res.status(400).json({
        success: false,
        message: "Cannot check availability for past dates. Please select today or a future date.",
        requestedDate: date,
        minimumDate: today.toISOString().split('T')[0]
      });
    }
    
    // ✅ Optional: Validate max date (e.g., 1 year in advance)
    const maxDate = new Date(today);
    maxDate.setFullYear(maxDate.getFullYear() + 1);
    
    if (inputDate > maxDate) {
      return res.status(400).json({
        success: false,
        message: "Cannot check availability more than 1 year in advance.",
        requestedDate: date,
        maximumDate: maxDate.toISOString().split('T')[0]
      });
    }

    const Appointment = require("../models/appointment.model");
    const availableSlots = await Appointment.findAvailableSlots(date);

    res.json({
      success: true,
      date,
      availableSlots,
      totalSlots: availableSlots.length,
    });
  } catch (error) {
    console.error('❌ Error fetching availability:', error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch availability",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Get appointments statistics (admin only)
router.get("/stats/summary", authorizeAdmin, async (req, res) => {
  try {
    const Appointment = require("../models/appointment.model");

    const stats = await Appointment.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const totalAppointments = await Appointment.countDocuments();
    const todaysAppointments = await Appointment.countDocuments({
      date: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999)),
      },
    });

    res.json({
      success: true,
      stats: {
        total: totalAppointments,
        today: todaysAppointments,
        byStatus: stats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch statistics",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;
