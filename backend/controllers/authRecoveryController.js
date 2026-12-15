"use strict";
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const model = require("../models/authModel");
const mail = require("../services/passwordMailService");
const sha = (value) => crypto.createHash("sha256").update(value).digest("hex");
const random = () => crypto.randomBytes(32).toString("hex");
function noStore(req, res, next) {
  res.set("Cache-Control", "no-store");
  next();
}
function emailOf(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}
async function forgotPassword(req, res) {
  const email = emailOf(req.body?.email);
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: "Email không hợp lệ." });
  if (!mail.configured())
    return res
      .status(503)
      .json({
        message: "Dịch vụ email chưa được cấu hình. Vui lòng thử lại sau.",
      });
  // Same outward response and no SMTP delay for unknown accounts. No raw token in response/logs.
  res.json({
    message:
      "Nếu email có tài khoản đang hoạt động, bạn sẽ nhận được liên kết đặt lại. Hãy kiểm tra hộp thư và thư rác.",
  });
  try {
    const token = random();
    if (await model.saveResetToken(email, sha(token)))
      await mail.sendResetEmail(email, token);
  } catch (err) {
    console.error(
      "[Password recovery] Failed:",
      err.code || err.name || "Error",
    );
  }
}
async function resetPassword(req, res) {
  const token = req.body?.token,
    password = req.body?.mat_khau;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
    return res
      .status(400)
      .json({ message: "Liên kết không hợp lệ hoặc đã hết hạn." });
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return res
      .status(400)
      .json({ message: "Mật khẩu tối thiểu 8 ký tự và tối đa 72 byte." });
  const hash = sha(token);
  if (!(await model.hasValidResetToken(hash)))
    return res
      .status(400)
      .json({ message: "Liên kết không hợp lệ hoặc đã hết hạn." });
  const passwordHash = await bcrypt.hash(password, 12);
  if (!(await model.consumeResetToken(hash, passwordHash)))
    return res
      .status(400)
      .json({ message: "Liên kết không hợp lệ hoặc đã hết hạn." });
  return res.json({
    message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.",
  });
}
module.exports = { noStore, forgotPassword, resetPassword };
