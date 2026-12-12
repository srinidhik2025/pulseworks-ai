
import multer from 'multer';
import path from 'node:path';

const storage = multer.memoryStorage();

const allowedTypes = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    '.docx'
  ],
  'text/plain': ['.txt']
};

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = allowedTypes[file.mimetype];

  if (allowedExtensions?.includes(extension)) {
    cb(null, true);
  } else {
    const error = new Error(
      'Only JPG, PNG, WEBP, PDF, DOCX and TXT files are allowed.'
    );
    error.status = 415;
    cb(error, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter
});

export default upload;
