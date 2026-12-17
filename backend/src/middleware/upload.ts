import multer from "multer";
import path from "node:path";

const allowedTypes: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".txt": "text/plain"
};
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (allowedTypes[path.extname(file.originalname).toLowerCase()] !== file.mimetype) {
      return callback(new Error("Unsupported file type. Use PDF, JPEG, PNG, or plain text."));
    }
    callback(null, true);
  }
});
