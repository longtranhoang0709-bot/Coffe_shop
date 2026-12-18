-- Chạy trên cơ sở dữ liệu của ứng dụng. Khối lượng nhập không phải tồn thành phẩm.
CREATE TABLE IF NOT EXISTS LO_NHAP_CA_PHE_TUOI (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ma_lo VARCHAR(40) NOT NULL UNIQUE,
  nha_cung_cap VARCHAR(150) NOT NULL,
  lien_he VARCHAR(100) NULL,
  xuat_xu VARCHAR(200) NOT NULL,
  loai_ca_phe VARCHAR(80) NOT NULL,
  ngay_nhap DATE NOT NULL,
  khoi_luong_kg DECIMAL(10,3) NOT NULL CHECK (khoi_luong_kg > 0),
  don_gia_kg INT UNSIGNED NOT NULL,
  ghi_chu VARCHAR(500) NULL,
  nguoi_nhap INT NOT NULL,
  nguoi_cap_nhat INT NOT NULL,
  da_huy BOOLEAN NOT NULL DEFAULT FALSE,
  phien_ban INT UNSIGNED NOT NULL DEFAULT 1,
  ngay_cap_nhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (nguoi_nhap) REFERENCES NGUOI_DUNG(ma_nguoi_dung),
  FOREIGN KEY (nguoi_cap_nhat) REFERENCES NGUOI_DUNG(ma_nguoi_dung),
  INDEX (ngay_nhap, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
