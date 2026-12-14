import multer from "multer";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const hasPdfExtension = file.originalname.toLowerCase().endsWith(".pdf");

  if (!isPdfMime || !hasPdfExtension) {
    const error = new Error("Only PDF files are allowed.");
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});

/**
 * Middleware to handle single PDF upload under the "file" form field
 * and return clean JSON errors for Multer size/type violations.
 */
export const uploadSinglePdf = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "File is too large. Maximum allowed size is 10 MB.",
        });
      }

      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "Invalid file upload.",
    });
  });
};
