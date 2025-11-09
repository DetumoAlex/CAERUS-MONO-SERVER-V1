// Import passport core and Google OAuth strategy
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

// Import User model for DB operations
const User = require("../models/user.model");

// JWT token generator utility
const { generateToken } = require("./jwt");

// Configure the Google OAuth strategy for Passport
passport.use(
  new GoogleStrategy(
    {
      // Credentials and callback URL pulled from environment variables
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    // Verify callback: runs after Google authenticates the user
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Check if user with this Google ID already exists in our DB
        let user = await User.findOne({ googleId: profile.id });

        // If user doesn't exist, create a new user record
        if (!user) {
          user = new User({
            googleId: profile.id,
            email: profile.emails[0].value, // Get primary email from Google profile
            name: profile.displayName, // Get display name
          });
          await user.save();
        }

        // Generate a JWT token for the authenticated user
        const token = generateToken({ id: user._id, role: user.role });

        // Pass the user and token to the next middleware (or route handler)
        return done(null, { user, token });
      } catch (error) {
        // Handle errors during DB operation or token generation
        return done(error, null);
      }
    }
  )
);

// Export the configured passport instance for use in your app
module.exports = passport;
