-- UTF-8; sao luu truoc khi chay. CHI dung cho ban demo, phi mau 30000 VND.
-- Dieu chinh muc phi va bat/tat theo hop dong van chuyen thuc te trong Admin.
-- Khong thay doi schema, khong sua cac vung cu. Chay lai khong tao trung vung packed-only cung ten tinh.
USE coffe_demo;
SET NAMES utf8mb4;
INSERT INTO KHU_VUC_GIAO_HANG
(ten_khu_vuc,tinh_thanh,phuong_xa,cho_giao_do_uong,cho_giao_dong_goi,phi_giao_hang,dang_ap_dung)
SELECT CONCAT('Giao cà phê đóng gói - ',p.tinh_thanh),p.tinh_thanh,'*',0,1,30000,1
FROM (
SELECT 'TP Ho Chi Minh' AS tinh_thanh
UNION ALL SELECT 'Hà Nội' AS tinh_thanh
UNION ALL SELECT 'Hải Phòng' AS tinh_thanh
UNION ALL SELECT 'Huế' AS tinh_thanh
UNION ALL SELECT 'Đà Nẵng' AS tinh_thanh
UNION ALL SELECT 'Cần Thơ' AS tinh_thanh
UNION ALL SELECT 'Lai Châu' AS tinh_thanh
UNION ALL SELECT 'Điện Biên' AS tinh_thanh
UNION ALL SELECT 'Sơn La' AS tinh_thanh
UNION ALL SELECT 'Lạng Sơn' AS tinh_thanh
UNION ALL SELECT 'Cao Bằng' AS tinh_thanh
UNION ALL SELECT 'Tuyên Quang' AS tinh_thanh
UNION ALL SELECT 'Lào Cai' AS tinh_thanh
UNION ALL SELECT 'Thái Nguyên' AS tinh_thanh
UNION ALL SELECT 'Phú Thọ' AS tinh_thanh
UNION ALL SELECT 'Bắc Ninh' AS tinh_thanh
UNION ALL SELECT 'Hưng Yên' AS tinh_thanh
UNION ALL SELECT 'Ninh Bình' AS tinh_thanh
UNION ALL SELECT 'Quảng Ninh' AS tinh_thanh
UNION ALL SELECT 'Thanh Hóa' AS tinh_thanh
UNION ALL SELECT 'Nghệ An' AS tinh_thanh
UNION ALL SELECT 'Hà Tĩnh' AS tinh_thanh
UNION ALL SELECT 'Quảng Trị' AS tinh_thanh
UNION ALL SELECT 'Quảng Ngãi' AS tinh_thanh
UNION ALL SELECT 'Gia Lai' AS tinh_thanh
UNION ALL SELECT 'Khánh Hòa' AS tinh_thanh
UNION ALL SELECT 'Lâm Đồng' AS tinh_thanh
UNION ALL SELECT 'Đắk Lắk' AS tinh_thanh
UNION ALL SELECT 'Đồng Nai' AS tinh_thanh
UNION ALL SELECT 'Tây Ninh' AS tinh_thanh
UNION ALL SELECT 'Vĩnh Long' AS tinh_thanh
UNION ALL SELECT 'Đồng Tháp' AS tinh_thanh
UNION ALL SELECT 'Cà Mau' AS tinh_thanh
UNION ALL SELECT 'An Giang' AS tinh_thanh
) p
WHERE NOT EXISTS (SELECT 1 FROM KHU_VUC_GIAO_HANG z
WHERE z.tinh_thanh COLLATE utf8mb4_unicode_ci = CONVERT(p.tinh_thanh USING utf8mb4) COLLATE utf8mb4_unicode_ci
AND z.phuong_xa='*' AND z.cho_giao_do_uong=0 AND z.cho_giao_dong_goi=1);
SELECT ma_khu_vuc,ten_khu_vuc,tinh_thanh,phuong_xa,phi_giao_hang,dang_ap_dung
FROM KHU_VUC_GIAO_HANG WHERE phuong_xa='*' ORDER BY tinh_thanh;
