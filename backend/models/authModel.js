const pool = require("../config/db");

async function findRoleByCode(roleCode) {
  const [rows] = await pool.execute(
    "SELECT ma_vai_tro, ky_hieu_vai_tro FROM VAI_TRO WHERE ky_hieu_vai_tro = ? LIMIT 1",
    [roleCode],
  );
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT n.ma_nguoi_dung, n.ma_vai_tro, n.ho_ten, n.email,
            n.so_dien_tho AS so_dien_thoai, n.mat_khau_ma_hoa, n.auth_version, n.trang_thai, n.ngay_tao,
            v.ky_hieu_vai_tro AS vai_tro
     FROM NGUOI_DUNG AS n
     JOIN VAI_TRO AS v ON v.ma_vai_tro = n.ma_vai_tro
     WHERE n.email = ? LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

async function findPublicById(userId) {
  const [rows] = await pool.execute(
    `SELECT n.ma_nguoi_dung, n.ho_ten, n.email, n.so_dien_tho AS so_dien_thoai,
            n.trang_thai, n.ngay_tao, v.ky_hieu_vai_tro AS vai_tro
     FROM NGUOI_DUNG AS n
     JOIN VAI_TRO AS v ON v.ma_vai_tro = n.ma_vai_tro
     WHERE n.ma_nguoi_dung = ? LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

async function createCustomer({
  roleId,
  ho_ten,
  email,
  so_dien_thoai,
  passwordHash,
}) {
  const [result] = await pool.execute(
    `INSERT INTO NGUOI_DUNG
       (ma_vai_tro, ho_ten, email, so_dien_tho, mat_khau_ma_hoa,
        trang_thai)
     VALUES (?, ?, ?, ?, ?, 'HOAT_DONG')`,
    [roleId, ho_ten, email, so_dien_thoai, passwordHash],
  );
  return result.insertId;
}

async function findSessionById(userId) {
  const [rows] = await pool.execute(
    `SELECT n.ma_nguoi_dung, n.ho_ten, n.email, n.so_dien_tho AS so_dien_thoai,
            n.trang_thai, n.ngay_tao, n.auth_version, v.ky_hieu_vai_tro AS vai_tro
     FROM NGUOI_DUNG n JOIN VAI_TRO v ON v.ma_vai_tro=n.ma_vai_tro
     WHERE n.ma_nguoi_dung=? LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

async function saveResetToken(email, tokenHash) {
  // Moi lan yeu cau moi se thay the link cu.
  const [result] = await pool.execute(
    `UPDATE NGUOI_DUNG SET reset_token_hash=?, reset_token_expires=DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)
     WHERE email=? AND trang_thai='HOAT_DONG'`,
    [tokenHash, email],
  );
  return result.affectedRows === 1;
}

async function hasValidResetToken(hash) {
  const [rows] = await pool.execute(
    `SELECT ma_nguoi_dung FROM NGUOI_DUNG WHERE reset_token_hash=? AND reset_token_expires>UTC_TIMESTAMP()
     AND trang_thai='HOAT_DONG' LIMIT 1`,
    [hash],
  );
  return rows.length === 1;
}

async function consumeResetToken(hash, passwordHash) {
  // Atomic UPDATE: hai request dong thoi chi mot request thanh cong.
  const [result] = await pool.execute(
    `UPDATE NGUOI_DUNG SET mat_khau_ma_hoa=?, reset_token_hash=NULL, reset_token_expires=NULL,
       auth_version=auth_version+1 WHERE reset_token_hash=? AND reset_token_expires>UTC_TIMESTAMP()
       AND trang_thai='HOAT_DONG'`,
    [passwordHash, hash],
  );
  return result.affectedRows === 1;
}

module.exports = {
  findRoleByCode,
  findByEmail,
  findPublicById,
  createCustomer,
  findSessionById,
  saveResetToken,
  hasValidResetToken,
  consumeResetToken,
};
