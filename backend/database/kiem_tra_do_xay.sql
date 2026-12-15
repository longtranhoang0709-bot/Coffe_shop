-- Chi doc du lieu, khong sua bang hoac ton kho.
USE coffe_demo;
SELECT p.ma_san_pham, p.ten_san_pham, c.ten_danh_muc,
       b.ma_bien_the, b.ma_sku, b.ten_bien_the, b.khoi_luong_gram,
       b.do_xay, b.gia_ban, b.dang_ban, t.so_luong_ton
FROM SAN_PHAM p
JOIN DANH_MUC c ON c.ma_danh_muc = p.ma_danh_muc
LEFT JOIN BIEN_THE_SAN_PHAM b ON b.ma_san_pham = p.ma_san_pham
LEFT JOIN TON_KHO_SAN_PHAM t ON t.ma_bien_the = b.ma_bien_the
WHERE p.loai_san_pham = 'DONG_GOI'
ORDER BY p.ma_san_pham, b.khoi_luong_gram, b.do_xay;
