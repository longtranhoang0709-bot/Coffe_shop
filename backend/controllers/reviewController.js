"use strict";
const model = require("../models/reviewModel");
function pagination(req, res, defaultLimit) {
  const page = Number(req.query.page ?? 1),
    limit = Number(req.query.limit ?? defaultLimit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    res.status(400).json({ message: "Tham số phân trang không hợp lệ." });
    return null;
  }
  return { page, limit };
}
async function list(req, res) {
  const p = pagination(req, res, 6);
  if (!p) return;
  return res.json(await model.list(p.page, p.limit));
}
async function eligible(req, res) {
  const p = pagination(req, res, 20);
  if (!p) return;
  return res.json(
    await model.eligible(req.user.ma_nguoi_dung, p.page, p.limit),
  );
}
async function create(req, res) {
  const { ma_chi_tiet_don, so_sao, noi_dung } = req.body || {};
  if (
    !Number.isSafeInteger(ma_chi_tiet_don) ||
    ma_chi_tiet_don < 1 ||
    !Number.isInteger(so_sao) ||
    so_sao < 1 ||
    so_sao > 5 ||
    typeof noi_dung !== "string" ||
    !noi_dung.trim() ||
    noi_dung.trim().length > 1000
  ) {
    return res
      .status(400)
      .json({
        message:
          "Chọn sản phẩm đã mua, 1–5 sao và nhận xét từ 1 đến 1000 ký tự.",
      });
  }
  try {
    const id = await model.create(req.user.ma_nguoi_dung, {
      ma_chi_tiet_don,
      so_sao,
      noi_dung: noi_dung.trim(),
    });
    if (!id)
      return res
        .status(403)
        .json({
          message:
            "Chỉ được đánh giá sản phẩm trong đơn của bạn đã hoàn thành và thanh toán thành công.",
        });
    return res
      .status(201)
      .json({ ma_danh_gia: id, message: "Cảm ơn bạn đã gửi đánh giá." });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      return res
        .status(409)
        .json({ message: "Sản phẩm trong đơn này đã được bạn đánh giá." });
    throw err;
  }
}
module.exports = { list, eligible, create };
