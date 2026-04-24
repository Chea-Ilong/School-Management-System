import multer from 'multer';
import { env } from '../config/env.js';
import { createHttpError } from '../utils/httpError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadBytes,
    files: 5
  }
});

export const uploadFiles = upload.array('files', 5);

export const handleUploadError = (error, _req, _res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(createHttpError(400, `File size exceeds the ${env.maxUploadBytes} byte limit`));
    }

    return next(createHttpError(400, error.message));
  }

  return next(error);
};
