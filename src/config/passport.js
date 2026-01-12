const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/user.model');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log('Google Profile:', profile);

        // Extract user info from Google profile
        const email = profile.emails[0].value;
        const fullName = profile.displayName;
        const googleId = profile.id;
        const profilePicture = profile.photos[0]?.value;

        // Check if user already exists
        let user = await User.findOne({ email });

        if (user) {
          // User exists - update Google ID if not set
          if (!user.googleId) {
            user.googleId = googleId;
            user.profilePicture = profilePicture;
            await user.save();
          }
          console.log('✅ Existing user logged in via Google:', user.email);
          return done(null, user);
        }

        // User doesn't exist - create new user
        user = await User.create({
          email,
          fullName,
          googleId,
          profilePicture,
          isVerified: true, // Google accounts are pre-verified
          authProvider: 'google',
        });

        console.log('✅ New user created via Google:', user.email);
        return done(null, user);
        
      } catch (error) {
        console.error('❌ Google OAuth error:', error);
        return done(error, null);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;