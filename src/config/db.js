// Import mongoose library for connecting to MongoDB
const mongoose = require("mongoose");

// Import dotenv to load environment variables from a .env file
const dotenv = require("dotenv");

// Initialize dotenv to make environment variables available in process.env
dotenv.config();

/**
 * Asynchronously connects the application to MongoDB.
 *
 * Uses the connection string stored in the MONGO_URI environment variable.
 * Logs a success message on connection or an error message if connection fails.
 */
const connectDB = async () => {
  try {
    // Attempt to connect to MongoDB using the provided connection string
    await mongoose.connect(process.env.MONGO_URI);

    // Log success message if connection succeeds
    console.log("MongoDB connected successfully");
  } catch (error) {
    // Log error message if connection fails
    console.error("MongoDB connection failed:", error.message);

    // Exit the application process if unable to connect
    process.exit(1);
  }
};

// Export the connection function so it can be imported and run in app.js
module.exports = connectDB;
