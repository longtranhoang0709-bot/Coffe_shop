"use strict";
const pool = require("../config/db");

async function list() {
  const [rows] = await pool.query(
    `SELECT l.*, DATE_FORMAT(l.ngay_nhap, '%Y-%m-%d') AS ngay_nhap,
            n.ho_ten AS ten_nguoi_nhap, u.ho_ten AS ten_nguoi_cap_nhat,
            ROUND(l.khoi_luong_kg * l.don_gia_kg) AS thanh_tien
     FROM LO_NHAP_CA_PHE_TUOI l
     JOIN NGUOI_DUNG n ON n.ma_nguoi_dung = l.nguoi_nhap
     JOIN NGUOI_DUNG u ON u.ma_nguoi_dung = l.nguoi_cap_nhat
     ORDER BY l.ngay_nhap DESC, l.id DESC`,
  );
  return rows;
}

// Các cột được cố định tại đây, không lấy tên cột từ yêu cầu HTTP.
function fields(lot) {
  return [
    lot.ma_lo,
    lot.nha_cung_cap,
    lot.lien_he,
    lot.xuat_xu,
    lot.loai_ca_phe,
    lot.ngay_nhap,
    lot.khoi_luong_kg,
    lot.don_gia_kg,
    lot.ghi_chu,
  ];
}

async function create(lot, userId) {
  const [result] = await pool.execute(
    `INSERT INTO LO_NHAP_CA_PHE_TUOI
      (ma_lo, nha_cung_cap, lien_he, xuat_xu, loai_ca_phe, ngay_nhap,
       khoi_luong_kg, don_gia_kg, ghi_chu, nguoi_nhap, nguoi_cap_nhat)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...fields(lot), userId, userId],
  );
  return result.insertId;
}

async function update(id, version, lot, userId) {
  const changes = lot
    ? `ma_lo=?, nha_cung_cap=?, lien_he=?, xuat_xu=?, loai_ca_phe=?,
       ngay_nhap=?, khoi_luong_kg=?, don_gia_kg=?, ghi_chu=?`
    : "da_huy=1";
  const [result] = await pool.execute(
    `UPDATE LO_NHAP_CA_PHE_TUOI SET ${changes}, nguoi_cap_nhat=?, phien_ban=phien_ban+1
     WHERE id=? AND phien_ban=? AND da_huy=0`,
    [...(lot ? fields(lot) : []), userId, id, version],
  );
  return result.affectedRows;
}

module.exports = { list, create, update };
