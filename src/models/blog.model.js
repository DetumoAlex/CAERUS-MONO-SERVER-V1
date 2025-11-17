// models/blog.model.js
const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    content: {
      type: String,
      required: true,
    },

    // Auto-generated excerpt from content
    excerpt: {
      type: String,
      maxlength: 300,
    },

    // SEO Meta fields
    metaDescription: {
      type: String,
      maxlength: 160,
      trim: true,
    },

    metaKeywords: {
      type: [String],
      default: [],
    },

    // Featured image (main image for the post)
    featuredImage: {
      url: { type: String },
      public_id: { type: String },
      alt: { type: String, default: '' },
      caption: { type: String, default: '' },
    },

    // Additional images in content
    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
        alt: { type: String, default: '' },
        caption: { type: String, default: '' },
      },
    ],

    author: {
      type: String, // Can be changed to ObjectId if tied to an admin/user table
      required: true,
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },

    tags: {
      type: [String],
      default: [],
      validate: {
        validator: function(tags) {
          return tags.length <= 10;
        },
        message: 'Maximum 10 tags allowed'
      }
    },

    // Publishing and scheduling
    isPublished: {
      type: Boolean,
      default: false,
    },

    publishedAt: {
      type: Date,
    },

    // Schedule publishing for future date
    scheduledFor: {
      type: Date,
    },

    // Content metrics
    readingTime: {
      type: Number, // in minutes
      default: 0,
    },

    wordCount: {
      type: Number,
      default: 0,
    },

    // Engagement metrics
    viewCount: {
      type: Number,
      default: 0,
    },

    lastViewedAt: {
      type: Date,
    },

    // Content status
    status: {
      type: String,
      enum: ['draft', 'published', 'scheduled', 'archived'],
      default: 'draft',
    },

    // Soft delete
    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
    },

    // Content versioning
    version: {
      type: Number,
      default: 1,
    },

    // SEO and social media
    socialImage: {
      url: { type: String },
      public_id: { type: String },
    },
  },
  { 
    timestamps: true,
    // Add indexes for better query performance
    indexes: [
      { slug: 1 },
      { isPublished: 1, publishedAt: -1 },
      { tags: 1 },
      { author: 1 },
      { status: 1 },
      { scheduledFor: 1 },
    ]
  }
);

// Pre-save middleware to calculate reading time and word count
blogSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // Calculate word count
    const words = this.content.trim().split(/\s+/).length;
    this.wordCount = words;
    
    // Calculate reading time (average 200 words per minute)
    this.readingTime = Math.ceil(words / 200);
    
    // Generate excerpt if not provided
    if (!this.excerpt) {
      // Remove HTML tags and get first 150 characters
      const plainText = this.content.replace(/<[^>]*>/g, '');
      this.excerpt = plainText.length > 150 
        ? plainText.substring(0, 150).trim() + '...'
        : plainText;
    }
  }
  
  // Update status based on publishing state
  if (this.isModified('isPublished') || this.isModified('scheduledFor')) {
    if (this.scheduledFor && this.scheduledFor > new Date()) {
      this.status = 'scheduled';
      this.isPublished = false;
    } else if (this.isPublished) {
      this.status = 'published';
      if (!this.publishedAt) {
        this.publishedAt = new Date();
      }
    } else {
      this.status = 'draft';
    }
  }
  
  next();
});

// Method to increment view count
blogSchema.methods.incrementViewCount = function() {
  this.viewCount += 1;
  this.lastViewedAt = new Date();
  return this.save();
};

// Method to check if blog is scheduled
blogSchema.methods.isScheduled = function() {
  return this.scheduledFor && this.scheduledFor > new Date();
};

// Method to check if blog should be auto-published
blogSchema.methods.shouldAutoPublish = function() {
  return this.scheduledFor && this.scheduledFor <= new Date() && !this.isPublished;
};

// Static method to get blogs ready for auto-publishing
blogSchema.statics.getBlogsToAutoPublish = function() {
  return this.find({
    scheduledFor: { $lte: new Date() },
    isPublished: false,
    isDeleted: false,
    status: 'scheduled'
  });
};

// Virtual for formatted reading time
blogSchema.virtual('readingTimeFormatted').get(function() {
  if (this.readingTime === 1) return '1 min read';
  return `${this.readingTime} min read`;
});

// Ensure virtual fields are included when converting to JSON
blogSchema.set('toJSON', { virtuals: true });
blogSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Blog', blogSchema);