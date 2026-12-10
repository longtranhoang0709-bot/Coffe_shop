
USE coffe_demo;

ALTER TABLE DIA_CHI_NGUOI_DUNG
  ADD COLUMN vi_do DECIMAL(10,7) NULL,
  ADD COLUMN kinh_do DECIMAL(10,7) NULL;

ALTER TABLE DON_HANG
  ADD COLUMN vi_do_giao DECIMAL(10,7) NULL,
  ADD COLUMN kinh_do_giao DECIMAL(10,7) NULL,
  ADD COLUMN khoang_cach_km DECIMAL(8,2) NULL;

INSERT INTO KHU_VUC_GIAO_HANG
 (ten_khu_vuc,tinh_thanh,phuong_xa,cho_giao_do_uong,cho_giao_dong_goi,phi_giao_hang,dang_ap_dung)
SELECT 'Noi thanh TP HCM - vung ban kinh', 'TP Ho Chi Minh', '*', 1, 1, 15000, 1
WHERE NOT EXISTS (
  SELECT 1 FROM KHU_VUC_GIAO_HANG
  WHERE tinh_thanh='TP Ho Chi Minh' AND phuong_xa='*'
);

SELECT ma_khu_vuc,ten_khu_vuc,phuong_xa,phi_giao_hang
FROM KHU_VUC_GIAO_HANG WHERE phuong_xa='*';
