const blogService = require('../services/blog.service');
const { updateBlogSchema, getBlogsQuerySchema, scheduleBlogSchema } = require('../validations/blog.validation');
const { catchAsync, AppError } = require('../middlewares/error.middleware');
const { generateStructuredData, generateBreadcrumbs } = require('../utils/contentUtils');
require('dotenv').config();


const createBlog = async (req, res, next) => {
  try {
    console.log('🔍 Controller - createBlog called');
    console.log('🔍 Controller - req.user:', req.user);
    console.log('🔍 Controller - req.body:', req.body);
    
    const blog = await blogService.createBlog(req.body, req.files, req.user);
    console.log('✅ Controller - Blog created successfully');
    
    return res.status(201).json({ 
      status: 'success',
      message: 'Blog created successfully', 
      data: blog 
    });
  } catch (err) {
    console.error('💥 Controller - Error in createBlog:', err.message);
    return res.status(500).json({
      status: 'error',
      message: err.message || 'Failed to create blog'
    });
  }
};

// Get all blogs with filtering and pagination
const getAllBlogs = catchAsync(async (req, res, next) => {
  // Validate query parameters
  const { error, value } = getBlogsQuerySchema.validate(req.query);
  if (error) {
    return next(new AppError('Invalid query parameters: ' + error.details.map(detail => detail.message).join(', '), 400));
  }

  const result = await blogService.getAllBlogs(value);
  return res.status(200).json({ 
    status: 'success',
    message: 'Blogs fetched successfully', 
    data: result.blogs,
    pagination: result.pagination,
  });
});

// Get published blogs only (public endpoint)
const getPublishedBlogs = catchAsync(async (req, res, next) => {
  // Validate query parameters
  const { error, value } = getBlogsQuerySchema.validate(req.query);
  if (error) {
    return next(new AppError('Invalid query parameters: ' + error.details.map(detail => detail.message).join(', '), 400));
  }

  const result = await blogService.getPublishedBlogs(value);
  return res.status(200).json({ 
    status: 'success',
    message: 'Published blogs fetched successfully', 
    data: result.blogs,
    pagination: result.pagination
  });
});

// Get blog by slug or ID with SEO data
const getBlogBySlugOrId = catchAsync(async (req, res, next) => {
  const blog = await blogService.getBlogBySlugOrId(req.params.identifier);
  
  // Increment view count (don't await to avoid slowing response)
  blog.incrementViewCount().catch(err => console.error('Failed to increment view count:', err));
  
  // Generate SEO data
  const structuredData = generateStructuredData(blog);
  const breadcrumbs = generateBreadcrumbs(blog);
  
  return res.status(200).json({ 
    status: 'success',
    message: 'Blog fetched successfully', 
    data: {
      blog,
      seo: {
        structuredData,
        breadcrumbs,
        metaTitle: blog.title,
        metaDescription: blog.metaDescription || blog.excerpt,
        metaKeywords: blog.metaKeywords.length > 0 ? blog.metaKeywords : blog.tags,
        canonicalUrl: `${process.env.CLIENT_ORIGIN || ''}/blog/${blog.slug}`,
        featuredImage: blog.featuredImage?.url || blog.images?.[0]?.url
      }
    }
  });
});

// Update blog
const updateBlog = catchAsync(async (req, res, next) => {
  // Validate request body
  const { error, value } = updateBlogSchema.validate(req.body);
  if (error) {
    return next(new AppError('Validation error: ' + error.details.map(detail => detail.message).join(', '), 400));
  }

  const blog = await blogService.updateBlog(req.params.identifier, value, req.files);
  return res.status(200).json({ 
    status: 'success',
    message: 'Blog updated successfully', 
    data: blog 
  });
});

const publishBlog = async (req, res, next) => {
  try {
    console.log('🔍 Controller - publishBlog called with params:', req.params);
    
    // Make sure req.params.id exists
    if (!req.params.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Blog ID is required'
      });
    }
    
    const blog = await blogService.publishBlog(req.params.id);
    const action = blog.isPublished ? 'published' : 'unpublished'; // Make sure this is req.params.id

    return res.status(200).json({ 
      status: 'published',
      message: `Blog ${action} successfully`, 
      data: blog 
    });
  } catch (err) {
    console.error('💥 Controller - Error in publishBlog:', err.message);
  }
};

// Delete blog (soft delete)
const deleteBlog = catchAsync(async (req, res, next) => {
  try {
    await blogService.deleteBlog(req.params.id);
    return res.status(200).json({ 
      status: 'success',
      message: 'Blog deleted successfully' 
    });
  } catch (error) {
    console.error('💥 Controller - Error in deleteBlog:', error.message);
    return res.status(500).json({ 
      status: 'error',
      message: 'Failed to delete blog' 
    });
  }
});

// Get blog statistics with enhanced metrics
const getBlogStats = catchAsync(async (req, res, next) => {
  const stats = await blogService.getBlogStats();
  return res.status(200).json({ 
    status: 'success',
    message: 'Blog statistics fetched successfully', 
    data: stats 
  });
});

// Get scheduled blogs
const getScheduledBlogs = catchAsync(async (req, res, next) => {
  const scheduledBlogs = await scheduledPublishingService.getScheduledBlogs();
  return res.status(200).json({
    status: 'success',
    message: 'Scheduled blogs fetched successfully',
    data: scheduledBlogs
  });
});

// Schedule a blog for future publishing
const scheduleBlog = catchAsync(async (req, res, next) => {
  const { error, value } = scheduleBlogSchema.validate(req.body);
  if (error) {
    return next(new AppError('Validation error: ' + error.details.map(detail => detail.message).join(', '), 400));
  }

  const blog = await scheduledPublishingService.rescheduleBlog(req.params.id, value.scheduledFor);
  return res.status(200).json({
    status: 'success',
    message: 'Blog scheduled successfully',
    data: blog
  });
});

// Cancel scheduled publishing
const cancelScheduledPublishing = catchAsync(async (req, res, next) => {
  const blog = await scheduledPublishingService.cancelScheduledPublishing(req.params.id);
  return res.status(200).json({
    status: 'success',
    message: 'Scheduled publishing cancelled',
    data: blog
  });
});

// Manually trigger auto-publish (admin endpoint)
const triggerAutoPublish = catchAsync(async (req, res, next) => {
  const result = await scheduledPublishingService.autoPublishScheduledBlogs();
  return res.status(200).json({
    status: 'success',
    message: result.message,
    data: result
  });
});

// Get popular blogs (by view count)
const getPopularBlogs = catchAsync(async (req, res, next) => {
  const { error, value } = getBlogsQuerySchema.validate(req.query);
  if (error) {
    return next(new AppError('Invalid query parameters: ' + error.details.map(detail => detail.message).join(', '), 400));
  }

  // Override sort to get popular blogs
  value.sortBy = 'viewCount';
  value.sortOrder = 'desc';
  value.published = 'true'; // Only published blogs

  const result = await blogService.getAllBlogs(value);
  return res.status(200).json({
    status: 'success',
    message: 'Popular blogs fetched successfully',
    data: result.blogs,
    pagination: result.pagination
  });
});

module.exports = {
  createBlog,
  getAllBlogs,
  getPublishedBlogs,
  getBlogBySlugOrId,
  updateBlog,
  publishBlog,
  deleteBlog,
  getBlogStats,
  getScheduledBlogs,
  scheduleBlog,
  cancelScheduledPublishing,
  triggerAutoPublish,
  getPopularBlogs,
};