const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const httpError = require('./httpError');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'memories');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_FILES = 6;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per photo
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(httpError(400, 'Only JPG, PNG or WEBP images are allowed')),
});

const receivePhotos = (req, res, next) =>
  upload.array('photos', MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(httpError(400, 'Each photo must be 5 MB or smaller'));
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(httpError(400, `You can upload at most ${MAX_FILES} photos at a time`));
    }
    next(err);
  });

const filePath = (name) => path.join(UPLOAD_DIR, path.basename(name));
const removeFiles = (names) => names.forEach((n) => fs.unlink(filePath(n), () => {}));

function cleanupOnError(req, res, next) {
  res.on('finish', () => {
    if (res.statusCode >= 400 && req.files) removeFiles(req.files.map((f) => f.filename));
  });
  next();
}

function looksLikeImage(file) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const webp = buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  return jpg || png || webp;
}

module.exports = { receivePhotos, cleanupOnError, looksLikeImage, removeFiles, filePath, MAX_FILES };