const express = require("express");
const multer = require("multer");
const router = express.Router();
const blogController = require("../controllers/blog.controller");
const { authMiddleware, authorizeAdmin, } = require("../middlewares/auth.middleware");

// Configure multer for file uploads
const upload = multer({
  dest: "uploads/", // Temporary upload directory
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
    files: 10, // Maximum 10 files
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

// Health check endpoint
router.get('/health', (req, res) => {
  const uptime = process.uptime();
  const memory = process.memoryUsage();
  
  res.status(200).json({ 
    status: 'success',
    message: '✅ Blog service is healthy and running',
    uptime: {
      seconds: Math.floor(uptime),
      formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`
    },
    memory: {
      used: `${Math.round(memory.heapUsed / 1024 / 1024)} MB`,
      total: `${Math.round(memory.heapTotal / 1024 / 1024)} MB`,
      external: `${Math.round(memory.external / 1024 / 1024)} MB`
    },
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    timestamp: new Date().toISOString()
  });
});

// ADMIN ROUTES (require authentication) - Put specific routes BEFORE dynamic routes

// Get blog statistics - admin only (MUST be before /:id route)
router.get('/admin/stats', authMiddleware, authorizeAdmin, blogController.getBlogStats);

// Get all blogs (including drafts) - admin only
router.get('/admin/all', authMiddleware, authorizeAdmin, blogController.getAllBlogs);

// Get scheduled blogs - admin only
router.get('/admin/scheduled', authMiddleware, authorizeAdmin, blogController.getScheduledBlogs);

// Trigger manual auto-publish - admin only
router.post('/admin/auto-publish', authMiddleware, authorizeAdmin, blogController.triggerAutoPublish);

// Create new blog - admin only
router.post('/create', authMiddleware, authorizeAdmin, upload.array('images', 10), blogController.createBlog);

// PUBLIC ROUTES (no authentication required) - Put specific routes before dynamic

// Get all published blogs (public endpoint)
router.get("/published", blogController.getPublishedBlogs);

// Get popular blogs by view count (public endpoint)
router.get("/popular", blogController.getPopularBlogs);

// DYNAMIC ROUTES - MUST BE LAST

// Get SEO recommendations for a blog (admin)
router.get('/:id/seo', 
  authMiddleware, 
  authorizeAdmin, 
  async (req, res, next) => {
    try {
      const recommendations = await seoService.getSEORecommendations(req.params.id);
      res.status(200).json({
        status: 'success',
        message: 'SEO recommendations generated',
        data: recommendations
      });
    } catch (error) {
      if (error.message === 'Blog not found') {
        return res.status(404).json({ 
          status: 'error',
          message: error.message 
        });
      }
      next(error);
    }
  }
);

// Schedule/reschedule a blog - admin only
router.post('/:id/schedule', 
  authMiddleware, 
  authorizeAdmin, 
  blogController.scheduleBlog
);

// Cancel scheduled publishing - admin only
router.delete('/:id/schedule', 
  authMiddleware, 
  authorizeAdmin, 
  blogController.cancelScheduledPublishing
);

// Update blog - admin only
router.put('/:id', authMiddleware, authorizeAdmin, upload.array('images', 10), blogController.updateBlog);

// Toggle publish status - admin only
router.patch('/:id/publish', authMiddleware, authorizeAdmin, blogController.publishBlog);

// Delete blog - admin only
router.delete('/:id/delete', authMiddleware, authorizeAdmin, blogController.deleteBlog);

// Get specific blog by slug or ID (public endpoint) - MUST be last
router.get("/:id", blogController.getBlogBySlugOrId);

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ 
          status: 'error',
          message: "File too large. Maximum size is 5MB per file." 
        });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res
        .status(400)
        .json({ 
          status: 'error',
          message: "Too many files. Maximum is 10 files." 
        });
    }
    return res
      .status(400)
      .json({ 
        status: 'error',
        message: "File upload error: " + error.message 
      });
  }

  if (error.message === "Only image files are allowed") {
    return res.status(400).json({ 
      status: 'error',
      message: error.message 
    });
  }

  next(error);
});

module.exports = router;