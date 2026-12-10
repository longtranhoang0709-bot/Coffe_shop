const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const slots = require("../config/siteImageSlots");
const model = require("../models/siteImageModel");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "site");
const URL_PREFIX = "/uploads/site/";

function validSlot(req, res) {
  const config = slots[req.params.viTri];
  if (!config) {
    res.status(404).json({ message: "Vi tri anh khong ton tai." });
    return null;
  }
  return config;
}

function altValue(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string" || value.trim().length > 180) return null;
  return value.trim() || fallback;
}

// Kiem tra chu ky file, khong chi tin vao mimetype / ten file.
function detectImage(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "png";
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  )
    return "jpg";
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  return null;
}

function safeOwnedFile(fileUrl) {
  if (typeof fileUrl !== "string" || !fileUrl.startsWith(URL_PREFIX))
    return null;
  const name = fileUrl.slice(URL_PREFIX.length);
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(name)) return null;
  return path.join(UPLOAD_DIR, name);
}

async function unlinkOld(fileUrl) {
  const file = safeOwnedFile(fileUrl);
  if (file)
    await fs.unlink(file).catch((e) => {
      if (e.code !== "ENOENT") console.error("Loi xoa anh cu:", e);
    });
}

async function listPublic(req, res, next) {
  try {
    const uploaded = new Map((await model.list()).map((x) => [x.vi_tri, x]));
    const images = Object.entries(slots).map(([vi_tri, meta]) => {
      const row = uploaded.get(vi_tri);
      return {
        vi_tri,
        ten_vi_tri: meta.ten_vi_tri,
        ti_le_goi_y: meta.ti_le_goi_y,
        duong_dan_mac_dinh: meta.duong_dan_mac_dinh,
        duong_dan_anh: row?.duong_dan_anh || meta.duong_dan_mac_dinh,
        van_ban_thay_the: row?.van_ban_thay_the || meta.mo_ta_mac_dinh,
        la_anh_mac_dinh: !row,
        ngay_cap_nhat: row?.ngay_cap_nhat || null,
      };
    });
    res.set("Cache-Control", "no-store");
    return res.json({ images });
  } catch (e) {
    next(e);
  }
}

async function upload(req, res, next) {
  const slot = validSlot(req, res);
  if (!slot) return;
  if (!req.file)
    return res
      .status(400)
      .json({ message: "Hay chon file anh (field: image)." });
  const ext = detectImage(req.file.buffer);
  if (!ext)
    return res.status(400).json({
      message: "Noi dung tep khong phai anh JPEG, PNG hoac WEBP hop le.",
    });
  const mimeExt = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[req.file.mimetype];
  if (mimeExt !== ext)
    return res
      .status(400)
      .json({ message: "Dinh dang tep khong khop noi dung anh." });
  const alt = altValue(req.body.van_ban_thay_the, slot.mo_ta_mac_dinh);
  if (alt === null)
    return res.status(400).json({ message: "Mo ta anh toi da 180 ky tu." });
  const name = `${randomUUID()}.${ext}`;
  const location = path.join(UPLOAD_DIR, name);
  const url = `${URL_PREFIX}${name}`;
  let written = false;
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(location, req.file.buffer, { flag: "wx" });
    written = true;
    const old = await model.get(req.params.viTri);
    await model.upsert(req.params.viTri, url, alt);
    // Chi xoa file cu sau khi UPDATE MySQL thanh cong.
    await unlinkOld(old?.duong_dan_anh);
    return res.json({
      message: "Da cap nhat anh giao dien.",
      vi_tri: req.params.viTri,
      duong_dan_anh: url,
    });
  } catch (error) {
    if (written) await fs.unlink(location).catch(() => {});
    next(error);
  }
}

async function updateAlt(req, res, next) {
  const slot = validSlot(req, res);
  if (!slot) return;
  const alt = altValue(req.body?.van_ban_thay_the, slot.mo_ta_mac_dinh);
  if (alt === null)
    return res.status(400).json({ message: "Mo ta anh toi da 180 ky tu." });
  try {
    const updated = await model.updateAlt(req.params.viTri, alt);
    if (!updated)
      return res
        .status(409)
        .json({ message: "Chua co anh tai len. Hay tai anh truoc." });
    res.json({ message: "Da luu mo ta anh." });
  } catch (e) {
    next(e);
  }
}

async function reset(req, res, next) {
  if (!validSlot(req, res)) return;
  try {
    const old = await model.get(req.params.viTri);
    await model.remove(req.params.viTri);
    await unlinkOld(old?.duong_dan_anh);
    res.json({
      message: "Da phuc hoi anh mac dinh.",
      vi_tri: req.params.viTri,
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { listPublic, upload, updateAlt, reset };
