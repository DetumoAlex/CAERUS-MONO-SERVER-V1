const Blog = require('../models/blog.model');
const cloudinary = require('../config/cloudinary');
const {
  generateUniqueSlug,
  calculateReadingTime,
  calculateWordCount,
  generateExcerpt,
  generateMetaDescription,
  processTags,
  isValidScheduleDate,
  processContent,
  generateStructuredData,
  generateBreadcrumbs
} = require('../utils/contentUtils');


// Helper function to upload images to Cloudinary with optimization
const uploadImagesToCloudinary = async (files, folder = 'caerus_blog') => {
  if (!files || files.length === 0) return [];
  
  const uploadPromises = files.map(file => {
    return cloudinary.uploader.upload(file.path, {
      folder: folder,
      resource_type: 'auto',
      // Optimize images
      quality: 'auto:good',
      fetch_format: 'auto',
      // Generate multiple sizes for responsive images
      eager: [
        { width: 400, height: 300, crop: 'fill', quality: 'auto:good' },
        { width: 800, height: 600, crop: 'fill', quality: 'auto:good' },
        { width: 1200, height: 900, crop: 'fill', quality: 'auto:good' }
      ]
    });
  });
  
  const results = await Promise.all(uploadPromises);
  return results.map(result => ({
    url: result.secure_url,
    public_id: result.public_id,
    alt: '', // Will be filled by user input
    caption: '', // Will be filled by user input
    eager: result.eager // Contains optimized versions
  }));
};

// Helper function to delete images from Cloudinary
const deleteImagesFromCloudinary = async (images) => {
  if (!images || images.length === 0) return;
  
  const deletePromises = images.map(image => {
    return cloudinary.uploader.destroy(image.public_id);
  });
  
  await Promise.all(deletePromises);
};

// ✅ Create a blog with enhanced content management
exports.createBlog = async (data, files, user) => {
  // Process and validate content
  const processedContent = processContent(data.content);
  
  // Generate unique slug
  const slug = await generateUniqueSlug(data.title, Blog);
  
  // Process tags
  const tags = processTags(data.tags);
  
  // Validate scheduled date if provided
  if (data.scheduledFor && !isValidScheduleDate(data.scheduledFor)) {
    throw new Error('Scheduled date must be in the future');
  }
  
  // Upload images to Cloudinary if provided
  let images = [];
  let featuredImage = null;
  
  if (files && files.length > 0) {
    const uploadedImages = await uploadImagesToCloudinary(files);
    
    // Set first image as featured image if not specified
    if (uploadedImages.length > 0) {
      featuredImage = {
        url: uploadedImages[0].url,
        public_id: uploadedImages[0].public_id,
        alt: data.featuredImageAlt || data.title,
        caption: data.featuredImageCaption || ''
      };
      
      // Rest are content images
      images = uploadedImages.slice(1).map((img, index) => ({
        ...img,
        alt: data.imageAlts?.[index] || '',
        caption: data.imageCaptions?.[index] || ''
      }));
    }
  }
  
  // Generate content metrics
  const wordCount = calculateWordCount(processedContent);
  const readingTime = calculateReadingTime(processedContent);
  const excerpt = data.excerpt || generateExcerpt(processedContent);
  const metaDescription = generateMetaDescription(processedContent, data.metaDescription);
  
  // Determine publishing status
  let isPublished = false;
  let publishedAt = null;
  let status = 'draft';
  
  if (data.scheduledFor) {
    status = 'scheduled';
  } else if (data.isPublished) {
    isPublished = true;
    publishedAt = new Date();
    status = 'published';
  }

  // Create blog with enhanced data
  const blogData = {
    title: data.title,
    content: processedContent,
    excerpt,
    metaDescription,
    metaKeywords: data.metaKeywords || tags,
    featuredImage,
    images,
    author: user?.name || data.author,
    slug,
    tags,
    isPublished,
    publishedAt,
    scheduledFor: data.scheduledFor,
    wordCount,
    readingTime,
    status
  };

  const blog = await Blog.create(blogData);
  return blog;
};

// ✅ Get all blogs with filtering and pagination
exports.getAllBlogs = async (queryParams = {}) => {
  const {
    page = 1,
    limit = 10,
    search,
    tags,
    author,
    published,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = queryParams;

  // Build filter object
  const filter = { isDeleted: false };
  
  // Add published filter
  if (published !== undefined) {
    filter.isPublished = published === 'true';
  }
  
  // Add search functionality
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } }
    ];
  }
  
  // Filter by tags
  if (tags) {
    const tagArray = Array.isArray(tags) ? tags : tags.split(',');
    filter.tags = { $in: tagArray };
  }
  
  // Filter by author
  if (author) {
    filter.author = { $regex: author, $options: 'i' };
  }

  // Calculate pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);
  
  // Build sort object
  const sort = {};
  sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

  // Execute query with pagination
  const [blogs, total] = await Promise.all([
    Blog.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Blog.countDocuments(filter)
  ]);

  return {
    blogs,
    pagination: {
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      totalBlogs: total,
      published: blogs.filter(blog => blog.isPublished).length,
      hasNext: skip + blogs.length < total,
      hasPrev: parseInt(page) > 1
    }
  };
};

// ✅ Get blog by slug or ID
exports.getBlogBySlugOrId = async (identifier) => {

  if (!identifier) {
    throw new Error('Blog identifier is required');
  }
  
  let blog;
  
  // Check if identifier is a valid MongoDB ObjectId
  if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
    blog = await Blog.findOne({ _id: identifier, isDeleted: false });
  } else {
    blog = await Blog.findOne({ slug: identifier, isDeleted: false });
  }
  
  if (!blog) {
    throw new Error('Blog not found');
  }
  
  return blog;
};

// ✅ Update a blog with enhanced content management
exports.updateBlog = async (identifier, updates, files) => {
  // Find the blog first
  const existingBlog = await this.getBlogBySlugOrId(identifier);
  
  // Process content if being updated
  if (updates.content) {
    updates.content = processContent(updates.content);
  }
  
  // Generate new slug if title is being updated
  if (updates.title && updates.title !== existingBlog.title) {
    updates.slug = await generateUniqueSlug(updates.title, Blog, existingBlog._id);
  }

  // Process tags if provided
  if (updates.tags) {
    updates.tags = processTags(updates.tags);
  }

  // Validate scheduled date if provided
  if (updates.scheduledFor && !isValidScheduleDate(updates.scheduledFor)) {
    throw new Error('Scheduled date must be in the future');
  }

  // Handle image updates
  if (files && files.length > 0) {
    const uploadedImages = await uploadImagesToCloudinary(files);
    
    // Handle featured image
    if (uploadedImages.length > 0) {
      // Delete old featured image if exists
      if (existingBlog.featuredImage?.public_id) {
        await cloudinary.uploader.destroy(existingBlog.featuredImage.public_id);
      }
      
      updates.featuredImage = {
        url: uploadedImages[0].url,
        public_id: uploadedImages[0].public_id,
        alt: updates.featuredImageAlt || updates.title || existingBlog.title,
        caption: updates.featuredImageCaption || ''
      };
      
      // Handle additional images
      if (uploadedImages.length > 1) {
        // Delete old images from Cloudinary
        if (existingBlog.images && existingBlog.images.length > 0) {
          await deleteImagesFromCloudinary(existingBlog.images);
        }
        
        updates.images = uploadedImages.slice(1).map((img, index) => ({
          ...img,
          alt: updates.imageAlts?.[index] || '',
          caption: updates.imageCaptions?.[index] || ''
        }));
      }
    }
  }

  // Handle publishing logic
  if (updates.hasOwnProperty('isPublished')) {
    if (updates.isPublished && !existingBlog.publishedAt) {
      updates.publishedAt = new Date();
      updates.status = 'published';
      updates.scheduledFor = undefined; // Clear any schedule
    } else if (!updates.isPublished) {
      updates.status = 'draft';
    }
  }

  // Handle scheduling
  if (updates.scheduledFor) {
    updates.status = 'scheduled';
    updates.isPublished = false;
    updates.publishedAt = null;
  }

  // Generate SEO data if content or title changed
  if (updates.content || updates.title) {
    if (!updates.metaDescription) {
      updates.metaDescription = generateMetaDescription(
        updates.content || existingBlog.content, 
        updates.metaDescription
      );
    }
    
    if (!updates.excerpt) {
      updates.excerpt = generateExcerpt(updates.content || existingBlog.content);
    }
  }

  // Increment version
  updates.version = existingBlog.version + 1;

  // Update the blog
  const blog = await Blog.findByIdAndUpdate(
    existingBlog._id,
    updates,
    { new: true, runValidators: true }
  );

  return blog;
};

// ✅ Publish/Unpublish a blog
exports.publishBlog = async (identifier) => {
  const blog = await this.getBlogBySlugOrId(identifier);
  
  const updates = {
    isPublished: !blog.isPublished,
    publishedAt: !blog.isPublished ? new Date() : blog.publishedAt
  };

  const updatedBlog = await Blog.findByIdAndUpdate(
    blog._id,
    updates,
    { new: true }
  );

  return updatedBlog;
};

// ✅ Soft delete a blog
exports.deleteBlog = async (identifier) => {
  const blog = await this.getBlogBySlugOrId(identifier);
  
  // Delete images from Cloudinary
  if (blog.images && blog.images.length > 0) {
    await deleteImagesFromCloudinary(blog.images);
  }

  // Soft delete the blog
  await Blog.findByIdAndUpdate(blog._id, { isDeleted: true });
  
  return { message: 'Blog deleted successfully' };
};

// ✅ Get published blogs only (for public API)
exports.getPublishedBlogs = async (queryParams = {}) => {
  return this.getAllBlogs({ ...queryParams, published: 'true' });
};

// ✅ Get enhanced blog statistics
exports.getBlogStats = async () => {
  const [
    total,
    published,
    drafts,
    scheduled,
    archived,
    deleted,
    totalViews,
    avgReadingTime,
    mostPopular,
    recentlyPublished
  ] = await Promise.all([
    Blog.countDocuments({ isDeleted: false }),
    Blog.countDocuments({ status: 'published', isDeleted: false }),
    Blog.countDocuments({ status: 'draft', isDeleted: false }),
    Blog.countDocuments({ status: 'scheduled', isDeleted: false }),
    Blog.countDocuments({ status: 'archived', isDeleted: false }),
    Blog.countDocuments({ isDeleted: true }),
    Blog.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: null, totalViews: { $sum: '$viewCount' } } }
    ]),
    Blog.aggregate([
      { $match: { isDeleted: false, readingTime: { $gt: 0 } } },
      { $group: { _id: null, avgTime: { $avg: '$readingTime' } } }
    ]),
    Blog.find({ isDeleted: false, isPublished: true })
      .sort({ viewCount: -1 })
      .limit(5)
      .select('title slug viewCount readingTime'),
    Blog.find({ isDeleted: false, isPublished: true })
      .sort({ publishedAt: -1 })
      .limit(5)
      .select('title slug publishedAt readingTime')
  ]);

  // Get tag statistics
  const tagStats = await Blog.aggregate([
    { $match: { isDeleted: false, isPublished: true } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 }
  ]);

  return {
    overview: {
      total,
      published,
      drafts,
      scheduled,
      archived,
      deleted
    },
    engagement: {
      totalViews: totalViews[0]?.totalViews || 0,
      averageReadingTime: Math.round(avgReadingTime[0]?.avgTime || 0),
      mostPopular,
      recentlyPublished
    },
    content: {
      popularTags: tagStats.map(tag => ({
        name: tag._id,
        count: tag.count
      }))
    }
  };
};