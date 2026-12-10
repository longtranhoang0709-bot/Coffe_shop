
USE coffe_demo;

CREATE TABLE IF NOT EXISTS HINH_ANH_GIAO_DIEN (
  vi_tri VARCHAR(40) NOT NULL PRIMARY KEY,
  duong_dan_anh VARCHAR(500) NOT NULL,
  van_ban_thay_the VARCHAR(180) NOT NULL DEFAULT '',
  ngay_cap_nhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Khong INSERT mac dinh. Backend tra ve anh SVG cua Frontend neu chua upload.
SELECT COUNT(*) AS so_anh_tuy_chinh FROM HINH_ANH_GIAO_DIEN;
