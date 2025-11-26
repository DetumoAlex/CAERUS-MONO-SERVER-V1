const cron = require("node-cron");
const Appointment = require("./models/appointment.model");
const {
  sendAppointmentNotification,
} = require("./controllers/notification.controller");

// Run every day at 9 AM
cron.schedule("0 9 * * *", async () => {
  console.log("⏰ Running appointment reminder job...");

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const endOfTomorrow = new Date(tomorrow);
  endOfTomorrow.setHours(23, 59, 59, 999);

  // Find appointments for tomorrow
  const appointments = await Appointment.find({
    date: {
      $gte: tomorrow,
      $lte: endOfTomorrow,
    },
    status: "confirmed",
  });

  console.log(`📅 Found ${appointments.length} appointments for tomorrow`);

  // Send reminders
  for (const appointment of appointments) {
    try {
      await sendAppointmentNotification({
        appointmentId: appointment._id,
        type: "appointment_reminder",
        userId: appointment.userId, // Make sure this field exists
        metadata: {
          date: appointment.date,
          time: appointment.time,
        },
      });
      console.log(`✅ Reminder sent for appointment ${appointment._id}`);
    } catch (error) {
      console.error(
        `❌ Failed to send reminder for ${appointment._id}:`,
        error
      );
    }
  }
});
