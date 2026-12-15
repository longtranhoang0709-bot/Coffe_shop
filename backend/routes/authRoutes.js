"use strict";
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const crypto = require("node:crypto");
const { register, login, me } = require("../controllers/authController");
const recovery = require("../controllers/authRecoveryController");
const authMiddleware = require("../middlewares/authMiddleware");
const router = express.Router();
const limiter = (limit, windowMs = 15 * 60 * 1000, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Quá nhiều yêu cầu. Vui lòng thử lại sau." },
    ...extra,
  });
const emailLimit = limiter(3, 15 * 60 * 1000, {
  keyGenerator: (req) =>
    "email:" +
    crypto
      .createHash("sha256")
      .update(
        String(req.body?.email || "")
          .trim()
          .toLowerCase(),
      )
      .digest("hex"),
});
router.use(recovery.noStore);
router.post("/register", limiter(20), register);
router.post("/login", limiter(40), login);
router.get("/me", authMiddleware, me);
router.post(
  "/forgot-password",
  limiter(12),
  emailLimit,
  recovery.forgotPassword,
);
router.post("/reset-password", limiter(15), recovery.resetPassword);
module.exports = router;
