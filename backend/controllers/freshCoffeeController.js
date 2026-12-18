"use strict";
const model = require("../models/freshCoffeeModel");

function invalid(message) {
  throw Object.assign(new Error(message), { statusCode: 400 });
}

function parseLot(body) {
  function text(key, name, max, optional = false) {
    const raw = body?.[key] ?? "";
    if (typeof raw !== "string") invalid(name + " không hợp lệ.");
    const value = raw.trim();
    if (!optional && !value) invalid("Vui lòng nhập " + name + ".");
    if (value.length > max) invalid(name + " vượt quá " + max + " ký tự.");
    return value || null;
  }
  const code = text("ma_lo", "mã lô", 40);
  if (!/^[a-z0-9][a-z0-9._/-]*$/i.test(code))
    invalid("Mã lô chỉ gồm chữ không dấu, số và các dấu . _ / -");
  const date = text("ngay_nhap", "ngày nhập", 10);
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < "1000-01-01" ||
    date > today ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    invalid("Ngày nhập không hợp lệ hoặc nằm trong tương lai.");
  const kg = body.khoi_luong_kg;
  if (
    typeof kg !== "number" ||
    !/^\d{1,7}(\.\d{1,3})?$/.test(String(kg)) ||
    kg <= 0
  )
    invalid("Khối lượng phải lớn hơn 0, tối đa 3 chữ số thập phân.");
  const price = body.don_gia_kg;
  if (!Number.isSafeInteger(price) || price < 0 || price > 100000000)
    invalid("Đơn giá phải là số nguyên từ 0 đến 100.000.000 đồng/kg.");
  return {
    ma_lo: code.toUpperCase(),
    nha_cung_cap: text("nha_cung_cap", "nhà cung cấp", 150),
    lien_he: text("lien_he", "thông tin liên hệ", 100, true),
    xuat_xu: text("xuat_xu", "xuất xứ", 200),
    loai_ca_phe: text("loai_ca_phe", "loại cà phê", 80),
    ngay_nhap: date,
    khoi_luong_kg: kg,
    don_gia_kg: price,
    ghi_chu: text("ghi_chu", "ghi chú", 500, true),
  };
}

function handle(action) {
  return async (req, res, next) => {
    try {
      const actor = req.user.ma_nguoi_dung;
      if (action === "list") return res.json(await model.list());
      if (action === "create") {
        const id = await model.create(parseLot(req.body), actor);
        return res.status(201).json({ id });
      }
      const id = Number(req.params.id);
      const version = req.body?.phien_ban;
      if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        !Number.isSafeInteger(version) ||
        version < 1
      )
        invalid("Mã hoặc phiên bản phiếu không hợp lệ.");
      const lot = action === "cancel" ? null : parseLot(req.body);
      if (!(await model.update(id, version, lot, actor)))
        return res
          .status(409)
          .json({
            message:
              "Phiếu đã thay đổi hoặc bị hủy. Hãy đóng và làm mới danh sách.",
          });
      return res.json({ id });
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY")
        return res
          .status(409)
          .json({ message: "Mã lô đã được sử dụng. Vui lòng nhập mã khác." });
      if (err.statusCode === 400)
        return res.status(400).json({ message: err.message });
      return next(err);
    }
  };
}

module.exports = {
  list: handle("list"),
  create: handle("create"),
  edit: handle("edit"),
  cancel: handle("cancel"),
};
