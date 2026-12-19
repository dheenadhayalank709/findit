
import multer from "multer";
import sharp from "sharp";
import crypto from "node:crypto";
import cloudinary from "../config/cloudinary.js";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/avif",
    "image/tiff",
    "image/gif",
    "image/bmp",
    "application/octet-stream",
  ];

  if (allowedTypes.includes(file.mimetype.toLowerCase())) {
    return cb(null, true);
  }

  const error = new Error("Please upload a valid image file.");
  error.statusCode = 400;
  return cb(error);
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "findit/items",
        public_id: crypto.randomUUID(),
        resource_type: "image",
        format: "jpg",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(buffer);
  });
};

const processImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next();
    }

    const metadata = await sharp(req.file.buffer, {
      failOn: "none",
      limitInputPixels: 100000000,
    }).metadata();

    const supportedFormats = [
      "jpeg",
      "png",
      "webp",
      "heif",
      "tiff",
      "gif",
      "avif",
      "bmp",
    ];

    if (!supportedFormats.includes(metadata.format)) {
      const error = new Error(
        "Unsupported or invalid image format."
      );
      error.statusCode = 400;
      return next(error);
    }

    const optimizedBuffer = await sharp(req.file.buffer, {
      failOn: "none",
      limitInputPixels: 100000000,
    })
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({
        quality: 82,
        mozjpeg: true,
      })
      .toBuffer();

    const result = await uploadToCloudinary(optimizedBuffer);

    // Store Cloudinary details for the controller
    req.file.filename = result.public_id;
    req.file.path = result.secure_url;
    req.file.mimetype = "image/jpeg";
    req.file.size = result.bytes;
    req.file.cloudinaryPublicId = result.public_id;

    req.file.buffer = undefined;

    return next();

  } catch (error) {
    console.error("Cloudinary image upload error:", error);

    const imageError = new Error(
      "Unable to upload this photo. Please try again."
    );

    imageError.statusCode = 500;

    return next(imageError);
  }
};

const upload = {
  single: (fieldName) => [
    multerUpload.single(fieldName),
    processImage,
  ],
};

export default upload;
