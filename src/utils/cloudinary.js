// utils/cloudinary.js
const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload multiple images to Cloudinary
 * @param {Array} files - Multer file array
 * @param {String} folder - Cloudinary folder
 * @returns {Array} - Array of uploaded image objects
 */
const uploadImagesToCloudinary = async (files, folder) => {
  const uploads = files.map((file) => {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder },
        (error, result) => {
          if (result) {
            resolve({
              public_id: result.public_id,
              secure_url: result.secure_url,
            });
          } else {
            reject(error);
          }
        }
      );
      streamifier.createReadStream(file.buffer).pipe(stream);
    });
  });

  return Promise.all(uploads);
};

/**
 * Delete multiple images from Cloudinary
 * @param {Array} pictures - Array of { public_id }
 */
const deleteImagesFromCloudinary = async (pictures) => {
  const deletions = pictures.map((pic) =>
    cloudinary.uploader.destroy(pic.public_id)
  );
  return Promise.all(deletions);
};

module.exports = {
  uploadImagesToCloudinary,
  deleteImagesFromCloudinary,
};
