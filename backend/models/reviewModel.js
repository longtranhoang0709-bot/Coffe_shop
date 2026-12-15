"use strict";
const pool = require("../config/db");

// Do not expose email, phone, addresses or order codes in the public feed.
const verified = `d.trang_thai_don='HOAN_THANH'
  AND EXISTS (SELECT 1 FROM THANH_TOAN t WHERE t.ma_don_hang=d.ma_don_hang
              AND t.trang_thai_thanh_toan='THANH_CONG')`;
const publicFrom = `FROM DANH_GIA r
  JOIN CHI_TIET_DON_HANG ct ON ct.ma_chi_tiet_don=r.ma_chi_tiet_don
  JOIN DON_HANG d ON d.ma_don_hang=ct.ma_don_hang AND d.ma_nguoi_dung=r.ma_nguoi_dung
  JOIN NGUOI_DUNG n ON n.ma_nguoi_dung=r.ma_nguoi_dung
  JOIN BIEN_THE_SAN_PHAM b ON b.ma_bien_the=ct.ma_bien_the
  JOIN SAN_PHAM p ON p.ma_san_pham=b.ma_san_pham
  WHERE ${verified}`;

async function list(page, limit) {
  const [summary] = await pool.execute(
    `SELECT COUNT(*) AS tong, COALESCE(AVG(r.so_sao),0) AS diem_trung_binh ${publicFrom}`,
  );
  const [items] = await pool.execute(
    `SELECT r.ma_danh_gia,r.so_sao,r.noi_dung,r.ngay_danh_gia,
    SUBSTRING_INDEX(TRIM(n.ho_ten),' ',-1) AS ten_hien_thi,
    ct.ten_san_pham_luu AS ten_san_pham,ct.ten_bien_the_luu AS ten_bien_the,
    p.ma_san_pham
    ${publicFrom} ORDER BY r.ngay_danh_gia DESC,r.ma_danh_gia DESC LIMIT ? OFFSET ?`,
    [limit, (page - 1) * limit],
  );
  return {
    items,
    page,
    limit,
    tong: Number(summary[0].tong),
    diem_trung_binh: Number(summary[0].diem_trung_binh),
  };
}
async function eligible(userId, page, limit) {
  const from = `FROM CHI_TIET_DON_HANG ct JOIN DON_HANG d ON d.ma_don_hang=ct.ma_don_hang
    WHERE d.ma_nguoi_dung=? AND ${verified}
      AND NOT EXISTS (SELECT 1 FROM DANH_GIA r WHERE r.ma_chi_tiet_don=ct.ma_chi_tiet_don)`;
  const [count] = await pool.execute(`SELECT COUNT(*) AS tong ${from}`, [
    userId,
  ]);
  const [items] = await pool.execute(
    `SELECT ct.ma_chi_tiet_don,ct.ten_san_pham_luu AS ten_san_pham,
    ct.ten_bien_the_luu AS ten_bien_the,d.ma_don,d.ngay_hoan_thanh ${from}
    ORDER BY d.ngay_hoan_thanh DESC,ct.ma_chi_tiet_don DESC LIMIT ? OFFSET ?`,
    [userId, limit, (page - 1) * limit],
  );
  return { items, page, limit, tong: Number(count[0].tong) };
}
async function create(userId, { ma_chi_tiet_don, so_sao, noi_dung }) {
  // Atomic INSERT SELECT validates ownership and purchase state; unique key prevents double review.
  const [result] = await pool.execute(
    `INSERT INTO DANH_GIA (ma_nguoi_dung,ma_chi_tiet_don,so_sao,noi_dung)
    SELECT d.ma_nguoi_dung,ct.ma_chi_tiet_don,?,?
    FROM CHI_TIET_DON_HANG ct JOIN DON_HANG d ON d.ma_don_hang=ct.ma_don_hang
    WHERE ct.ma_chi_tiet_don=? AND d.ma_nguoi_dung=? AND ${verified}`,
    [so_sao, noi_dung, ma_chi_tiet_don, userId],
  );
  return result.affectedRows === 1 ? result.insertId : null;
}
module.exports = { list, eligible, create };
