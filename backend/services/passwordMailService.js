"use strict";
const nodemailer = require("nodemailer");
function configured() {
  return Boolean(
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.FRONTEND_URL &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      process.env.SMTP_FROM || process.env.SMTP_USER,
    ),
  );
}
async function sendResetEmail(email, token) {
  const url = new URL("/reset-password", process.env.FRONTEND_URL);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:")
    throw new Error("HTTPS required");
  // Fragment khong duoc gui den web server hay access log.
  url.hash = new URLSearchParams({ token }).toString();
  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  await transporter.sendMail({
    from: {
      name: "coffeShop",
      address: process.env.SMTP_FROM || process.env.SMTP_USER,
    },
    to: email,
    subject: "coffeShop - Đặt lại mật khẩu",
    text: `Bạn đã yêu cầu đặt lại mật khẩu coffeShop.\nMở liên kết sau trong vòng 15 phút:\n${url.href}\nNếu không yêu cầu, hãy bỏ qua email này.`,
  });
}
module.exports = { configured, sendResetEmail };
