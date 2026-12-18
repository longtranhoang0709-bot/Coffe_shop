// Download public administrative data only; no customer data is sent.
import { mkdir, writeFile, readFile } from "node:fs/promises";
const source =
  "https://raw.githubusercontent.com/thanglequoc/vietnamese-provinces-database/master/json/vn_only_simplified_json_generated_data_vn_units.json";
const raw = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], "utf8"))
  : await (async () => {
      const r = await fetch(source, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw Error(`HTTP ${r.status}`);
      return r.json();
    })();
if (!Array.isArray(raw) || raw.length !== 34)
  throw Error("Danh mục phải có 34 tỉnh/thành. Kiểm tra nguồn.");
const codes = new Set(),
  wardCodes = new Set();
const provinces = raw.map((p) => {
  if (
    !p.Code ||
    !p.FullName ||
    codes.has(p.Code) ||
    !Array.isArray(p.Wards) ||
    !p.Wards.length
  )
    throw Error("Dữ liệu tỉnh không hợp lệ");
  codes.add(p.Code);
  return {
    code: p.Code,
    name: p.FullName,
    wards: p.Wards.map((w) => {
      if (
        !w.Code ||
        !w.FullName ||
        w.ProvinceCode !== p.Code ||
        wardCodes.has(w.Code)
      )
        throw Error("Dữ liệu xã không hợp lệ");
      wardCodes.add(w.Code);
      return { code: w.Code, name: w.FullName };
    }),
  };
});
if (wardCodes.size !== 3321)
  throw Error(
    `Dữ liệu có ${wardCodes.size} đơn vị, cần kiểm tra thay đổi hành chính trước khi cập nhật.`,
  );
const out = new URL("../public/vn-address.json", import.meta.url);
await mkdir(new URL("../public/", import.meta.url), { recursive: true });
await writeFile(out, JSON.stringify(provinces));
console.log(
  `Đã lưu ${codes.size} tỉnh/thành, ${wardCodes.size} xã/phường/đặc khu: ${out.pathname}`,
);
