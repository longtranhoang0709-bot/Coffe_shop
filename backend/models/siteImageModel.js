const pool = require("../config/db");

async function list() {
  const [rows] = await pool.query(
    "SELECT vi_tri,duong_dan_anh,van_ban_thay_the,ngay_cap_nhat FROM HINH_ANH_GIAO_DIEN",
  );
  return rows;
}

async function get(viTri) {
  const [rows] = await pool.execute(
    "SELECT vi_tri,duong_dan_anh,van_ban_thay_the,ngay_cap_nhat FROM HINH_ANH_GIAO_DIEN WHERE vi_tri=? LIMIT 1",
    [viTri],
  );
  return rows[0] || null;
}

async function upsert(viTri, imagePath, alt) {
  await pool.execute(
    `INSERT INTO HINH_ANH_GIAO_DIEN (vi_tri,duong_dan_anh,van_ban_thay_the)
     VALUES (?,?,?) ON DUPLICATE KEY UPDATE
     duong_dan_anh=VALUES(duong_dan_anh),
     van_ban_thay_the=VALUES(van_ban_thay_the),ngay_cap_nhat=NOW()`,
    [viTri, imagePath, alt],
  );
}

async function updateAlt(viTri, alt) {
  const [result] = await pool.execute(
    "UPDATE HINH_ANH_GIAO_DIEN SET van_ban_thay_the=?,ngay_cap_nhat=NOW() WHERE vi_tri=?",
    [alt, viTri],
  );
  return result.affectedRows > 0;
}

async function remove(viTri) {
  await pool.execute("DELETE FROM HINH_ANH_GIAO_DIEN WHERE vi_tri=?", [viTri]);
}

module.exports = { list, get, upsert, updateAlt, remove };
