"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const model = require("../models/freshCoffeeModel");
const controller = require("../controllers/freshCoffeeController");

const lot = {
  ma_lo: " dl-001 ",
  nha_cung_cap: "Nông hộ thử nghiệm",
  xuat_xu: "Cầu Đất",
  loai_ca_phe: "Arabica",
  ngay_nhap: "2024-02-29",
  khoi_luong_kg: 12.345,
  don_gia_kg: 20000,
};

async function request(action, body) {
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(payload) { this.payload = payload; },
  };
  await controller[action](
    { body, params: { id: "7" }, user: { ma_nguoi_dung: 42 } },
    res,
    (err) => { throw err; },
  );
  return res;
}

test("Chuẩn hóa mã lô và dùng người nhập từ phiên đăng nhập", async (t) => {
  const create = t.mock.method(model, "create", async () => 7);
  const res = await request("create", { ...lot, nguoi_nhap: 999, da_huy: true });
  assert.equal(res.code, 201);
  const [data, actor] = create.mock.calls[0].arguments;
  assert.equal(actor, 42);
  assert.equal(data.ma_lo, "DL-001");
  assert.equal(data.khoi_luong_kg, 12.345);
  assert.equal(data.da_huy, undefined);
});

test("Từ chối dữ liệu sai trước khi ghi kho", async (t) => {
  const create = t.mock.method(model, "create", async () => 7);
  for (const invalid of [
    { ma_lo: "!" }, { nha_cung_cap: " " }, { xuat_xu: null },
    { loai_ca_phe: "" }, { ngay_nhap: "2025-02-29" }, { ngay_nhap: "2999-01-01" },
    { khoi_luong_kg: 0 }, { khoi_luong_kg: -2 }, { khoi_luong_kg: 1.0001 },
    { don_gia_kg: -1 }, { don_gia_kg: 100.5 },
  ]) {
    assert.equal((await request("create", { ...lot, ...invalid })).code, 400);
  }
  assert.equal(create.mock.callCount(), 0);
});

test("Báo trùng mã lô", async (t) => {
  t.mock.method(model, "create", async () => {
    throw Object.assign(new Error("duplicate"), { code: "ER_DUP_ENTRY" });
  });
  assert.equal((await request("create", lot)).code, 409);
});

test("Không sửa hoặc hủy phiếu đã thay đổi", async (t) => {
  const update = t.mock.method(model, "update", async () => 0);
  assert.equal((await request("edit", lot)).code, 400);
  assert.equal((await request("edit", { ...lot, phien_ban: 1 })).code, 409);
  assert.equal((await request("cancel", { phien_ban: 2 })).code, 409);
  assert.deepEqual(update.mock.calls[1].arguments, [7, 2, null, 42]);
});
