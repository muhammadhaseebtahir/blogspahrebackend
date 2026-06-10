const cloudinary = require('../config/cloudinary');

module.exports = (fileBuffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `blogsphere/${folder}`, resource_type: 'image' },
      (error, result) => (error ? reject(error) : resolve(result.secure_url))
    );
    stream.end(fileBuffer);
  });
