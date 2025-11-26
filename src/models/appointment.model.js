const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    fullname: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters long"],
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },

    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      validate: {
        validator: function (v) {
          // Remove spaces, hyphens, parentheses for validation
          const cleaned = v.replace(/[\s\-\(\)]/g, "");
          return /^\+?[\d]{10,}$/.test(cleaned);
        },
        message: "Please provide a valid phone number with at least 10 digits",
      },
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // null for guest appointments
    },

    date: {
      type: Date,
      required: [true, "Appointment date is required"],
      validate: {
        validator: function (v) {
          // Ensure appointment is not in the past
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return v >= today;
        },
        message: "Appointment date cannot be in the past",
      },
    },

    time: {
      type: String,
      required: [true, "Appointment time is required"],
      validate: {
        validator: function (v) {
          return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
        },
        message: "Time must be in HH:MM format (24-hour)",
      },
    },

    status: {
      type: String,
      enum: {
        values: ["pending", "confirmed", "cancelled", "completed"],
        message:
          "Status must be one of: pending, confirmed, cancelled, completed",
      },
      default: "pending",
    },

    googleEventId: {
      type: String,
      default: null,
    },

    // Additional tracking fields
    createdAt: {
      type: Date,
      default: Date.now,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },

    confirmedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    // Real estate specific fields (optional)
    propertyType: {
      type: String,
      enum: ["residential", "commercial", "land", "rental", "consultation"],
      default: "consultation",
    },

    appointmentType: {
      type: String,
      enum: [
        "property_viewing",
        "consultation",
        "document_signing",
        "evaluation",
      ],
      default: "consultation",
    },

    notes: {
      type: String,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      trim: true,
    },
  },
  {
    timestamps: true, // Automatically manage createdAt and updatedAt
    versionKey: false, // Remove __v field
  }
);

// Indexes for better query performance
appointmentSchema.index({ date: 1, time: 1 });
appointmentSchema.index({ email: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ createdAt: -1 });

// Compound index to prevent double booking
appointmentSchema.index(
  { date: 1, time: 1, status: 1 },
  {
    partialFilterExpression: { status: { $ne: "cancelled" } },
    name: "prevent_double_booking",
  }
);

// Pre-save middleware to update timestamps
appointmentSchema.pre("save", function (next) {
  if (this.isModified() && !this.isNew) {
    this.updatedAt = new Date();
  }

  // Set confirmation timestamp
  if (
    this.isModified("status") &&
    this.status === "confirmed" &&
    !this.confirmedAt
  ) {
    this.confirmedAt = new Date();
  }

  // Set cancellation timestamp
  if (
    this.isModified("status") &&
    this.status === "cancelled" &&
    !this.cancelledAt
  ) {
    this.cancelledAt = new Date();
  }

  next();
});

// Static methods for common queries
appointmentSchema.statics.findByDateRange = function (
  startDate,
  endDate,
  status = null
) {
  const filter = {
    date: { $gte: new Date(startDate), $lte: new Date(endDate) },
  };

  if (status) filter.status = status;

  return this.find(filter).sort({ date: 1, time: 1 });
};

appointmentSchema.statics.findAvailableSlots = async function (
  date,
  duration = 30
) {
  // Find all appointments for the given date
  const appointments = await this.find({
    date: new Date(date),
    status: { $ne: "cancelled" },
  })
    .select("time")
    .sort({ time: 1 });

  // Generate available time slots (9 AM to 5 PM)
  const availableSlots = [];
  const startHour = 9;
  const endHour = 17;

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += duration) {
      const timeSlot = `${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}`;

      // Check if this slot is already booked
      const isBooked = appointments.some((apt) => apt.time === timeSlot);
      if (!isBooked) {
        availableSlots.push(timeSlot);
      }
    }
  }

  return availableSlots;
};

// Instance methods
appointmentSchema.methods.toPublicJSON = function () {
  const appointment = this.toObject();

  // Remove sensitive information
  delete appointment.googleEventId;

  return {
    id: appointment._id,
    fullname: appointment.fullname,
    email: appointment.email,
    phone: appointment.phone,
    date: appointment.date,
    time: appointment.time,
    status: appointment.status,
    propertyType: appointment.propertyType,
    appointmentType: appointment.appointmentType,
    notes: appointment.notes,
    createdAt: appointment.createdAt,
    updatedAt: appointment.updatedAt,
    confirmedAt: appointment.confirmedAt,
    cancelledAt: appointment.cancelledAt,
  };
};

module.exports = mongoose.model("Appointment", appointmentSchema);
