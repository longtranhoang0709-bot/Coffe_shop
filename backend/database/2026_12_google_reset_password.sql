-- Run once, after backup. 20 tables remain unchanged in number.
USE coffe_demo;

ALTER TABLE NGUOI_DUNG
ADD COLUMN google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
ADD COLUMN reset_token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
ADD COLUMN reset_token_expires DATETIME NULL,
ADD COLUMN auth_version INT UNSIGNED NOT NULL DEFAULT 0,
ADD UNIQUE KEY UX_NGUOI_DUNG_GOOGLE_SUB (google_sub),
ADD UNIQUE KEY UX_NGUOI_DUNG_RESET_HASH (reset_token_hash);