
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import sharp from "sharp";
import crypto from "node:crypto";

const uploadPath = path.join(process.cwd(), "uploads");

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Store uploaded image temporarily in memory
const storage = multer.memoryStorage();

// Accept supported image MIME types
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

// Upload limit: 10 MB per image
const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

// Detect, convert and optimize the image
const processImage = async (req, res, next) => {
  let outputPath = null;

  try {
    if (!req.file) {
      return next();
    }

    // Detect actual image format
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
      const error = new Error("Unsupported or invalid image format.");
      error.statusCode = 400;

      return next(error);
    }

    // Generate a unique JPEG filename
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}.jpg`;

    outputPath = path.join(uploadPath, uniqueName);

    // Convert image into optimized JPEG
    await sharp(req.file.buffer, {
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
      .toFile(outputPath);

    // Update file information for the controller
    req.file.filename = uniqueName;
    req.file.path = outputPath;
    req.file.destination = uploadPath;
    req.file.mimetype = "image/jpeg";
    req.file.size = (await fsPromises.stat(outputPath)).size;

    // Release original image buffer after processing
    req.file.buffer = undefined;

    return next();

  } catch (error) {
    console.error("Image processing error:", error);

    // Remove incomplete output file if processing failed
    if (outputPath) {
      try {
        await fsPromises.unlink(outputPath);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.error(
            "Failed to clean up incomplete image:",
            cleanupError.message
          );
        }
      }
    }

    const imageError = new Error(
      "Unable to process this photo. Please try another image."
    );

    imageError.statusCode = 400;

    return next(imageError);
  }
};

// Export middleware in the order required by Express routes
const upload = {
  single: (fieldName) => [
    multerUpload.single(fieldName),
    processImage,
  ],
};

export default upload;
