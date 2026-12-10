const multer = require("multer");

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, parts: 2 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Chi nhan anh JPEG, PNG hoac WEBP."));
    }
    callback(null, true);
  },
});

module.exports = function siteImageUploadMiddleware(req, res, next) {
  uploader.single("image")(req, res, (err) => {
    if (!err) return next();
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res
      .status(status)
      .json({
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "Anh vuot qua 5 MB."
            : err.message || "Anh khong hop le.",
      });
  });
};
