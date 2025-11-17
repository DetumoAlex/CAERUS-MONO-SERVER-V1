// utils/contentUtils.js
const slugify = require('slugify');

/**
 * Generate a unique slug from title
 * @param {string} title - The blog title
 * @param {Object} BlogModel - The blog model to check for conflicts
 * @param {string} excludeId - ID to exclude from conflict check (for updates)
 * @returns {string} Unique slug
 */
const generateUniqueSlug = async (title, BlogModel, excludeId = null) => {
  let baseSlug = slugify(title, { lower: true, strict: true });
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug, isDeleted: false };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existing = await BlogModel.findOne(query);
    if (!existing) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
};

/**
 * Calculate reading time based on word count
 * @param {string} content - The blog content
 * @param {number} wordsPerMinute - Average reading speed (default: 200)
 * @returns {number} Reading time in minutes
 */
const calculateReadingTime = (content, wordsPerMinute = 200) => {
  const words = content.trim().split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
};

/**
 * Calculate word count
 * @param {string} content - The blog content
 * @returns {number} Word count
 */
const calculateWordCount = (content) => {
  return content.trim().split(/\s+/).length;
};

/**
 * Generate excerpt from content
 * @param {string} content - The blog content
 * @param {number} maxLength - Maximum excerpt length (default: 150)
 * @returns {string} Generated excerpt
 */
const generateExcerpt = (content, maxLength = 150) => {
  // Remove HTML tags
  const plainText = content.replace(/<[^>]*>/g, '');
  
  // Remove extra whitespace
  const cleanText = plainText.replace(/\s+/g, ' ').trim();
  
  if (cleanText.length <= maxLength) {
    return cleanText;
  }
  
  // Find the last complete word within the limit
  const truncated = cleanText.substring(0, maxLength);
  const lastSpaceIndex = truncated.lastIndexOf(' ');
  
  if (lastSpaceIndex > 0) {
    return truncated.substring(0, lastSpaceIndex) + '...';
  }
  
  return truncated + '...';
};

/**
 * Generate SEO-friendly meta description
 * @param {string} content - The blog content
 * @param {string} customDescription - Custom meta description
 * @returns {string} SEO meta description
 */
const generateMetaDescription = (content, customDescription = null) => {
  if (customDescription) {
    return customDescription.length > 160 
      ? customDescription.substring(0, 157) + '...'
      : customDescription;
  }
  
  return generateExcerpt(content, 160);
};

/**
 * Extract and clean tags
 * @param {Array|string} tags - Tags array or comma-separated string
 * @returns {Array} Clean tags array
 */
const processTags = (tags) => {
  if (!tags) return [];
  
  let tagArray = Array.isArray(tags) ? tags : tags.split(',');
  
  return tagArray
    .map(tag => tag.trim().toLowerCase())
    .filter(tag => tag.length > 0)
    .filter((tag, index, arr) => arr.indexOf(tag) === index) // Remove duplicates
    .slice(0, 10); // Limit to 10 tags
};

/**
 * Validate scheduled publishing date
 * @param {Date} scheduledDate - The scheduled date
 * @returns {boolean} Is valid schedule date
 */
const isValidScheduleDate = (scheduledDate) => {
  if (!scheduledDate) return true;
  
  const now = new Date();
  const scheduled = new Date(scheduledDate);
  
  // Must be in the future (at least 1 minute from now)
  return scheduled > new Date(now.getTime() + 60000);
};

/**
 * Process content for security and consistency
 * @param {string} content - Raw content
 * @returns {string} Processed content
 */
const processContent = (content) => {
  if (!content) return '';
  
  // Basic HTML sanitization (you might want to use a library like DOMPurify for production)
  let processed = content.trim();
  
  // Remove script tags for security
  processed = processed.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove dangerous event handlers
  processed = processed.replace(/on\w+="[^"]*"/gi, '');
  
  return processed;
};

/**
 * Generate breadcrumb data for SEO
 * @param {Object} blog - Blog object
 * @returns {Object} Breadcrumb structured data
 */
const generateBreadcrumbs = (blog) => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": process.env.CLIENT_ORIGIN || "/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blog",
        "item": `${process.env.CLIENT_ORIGIN || ""}/blog`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": blog.title,
        "item": `${process.env.CLIENT_ORIGIN || ""}/blog/${blog.slug}`
      }
    ]
  };
};

/**
 * Generate structured data for SEO
 * @param {Object} blog - Blog object
 * @returns {Object} Structured data for blog post
 */
const generateStructuredData = (blog) => {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.title,
    "description": blog.metaDescription || blog.excerpt,
    "image": blog.featuredImage?.url || blog.images?.[0]?.url,
    "author": {
      "@type": "Person",
      "name": blog.author
    },
    "publisher": {
      "@type": "Organization",
      "name": "Caerus",
      "logo": {
        "@type": "ImageObject",
        "url": `${process.env.CLIENT_ORIGIN || ""}/logo.png`
      }
    },
    "datePublished": blog.publishedAt,
    "dateModified": blog.updatedAt,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${process.env.CLIENT_ORIGIN || ""}/blog/${blog.slug}`
    },
    "wordCount": blog.wordCount,
    "keywords": blog.tags.join(', ')
  };
};

module.exports = {
  generateUniqueSlug,
  calculateReadingTime,
  calculateWordCount,
  generateExcerpt,
  generateMetaDescription,
  processTags,
  isValidScheduleDate,
  processContent,
  generateBreadcrumbs,
  generateStructuredData,
};