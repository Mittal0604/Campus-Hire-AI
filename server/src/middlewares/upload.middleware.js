import multer from 'multer';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Only PDF files (application/pdf) are allowed.');
      error.statusCode = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

const singleResumeUpload = upload.single('resume');

/**
 * Memory-only PDF upload middleware (max 5MB) with HTTP 400 normalization for Multer errors.
 */
export const uploadResumePdf = (req, res, next) => {
  singleResumeUpload(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Resume file size must not exceed 5MB.'
          : err.message || 'Invalid file upload request.';
      return res.status(400).json({ message });
    }

    return res.status(err.statusCode || 400).json({
      message: err.message || 'Invalid file upload.',
    });
  });
};
