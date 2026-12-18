<script setup>
import { computed, onMounted, ref } from "vue";
import { Plus, Sprout, RefreshCw } from "lucide-vue-next";
import { useAuthStore } from "../../stores/auth";
import {
  freshLots,
  createFreshLot,
  editFreshLot,
  cancelFreshLot,
} from "../../api/admin";
import { errorText } from "../../api/axios";

const auth = useAuthStore();
const rows = ref([]),
  loading = ref(false),
  saving = ref(false);
const error = ref(""),
  notice = ref(""),
  formError = ref("");
const search = ref(""),
  from = ref(""),
  to = ref(""),
  cancelled = ref(false);
const form = ref(null),
  mode = ref("view");
const today = () =>
  new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const normalize = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .trim();
const number = (v) =>
  Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 3 });
const money = (v) => number(v) + " ₫";
const date = (v) => v.split("-").reverse().join("/");
const suppliers = computed(() => [
  ...new Set(rows.value.filter((r) => !r.da_huy).map((r) => r.nha_cung_cap)),
]);
const filtered = computed(() => {
  const q = normalize(search.value);
  return rows.value.filter(
    (r) =>
      Boolean(r.da_huy) === cancelled.value &&
      (!from.value || r.ngay_nhap >= from.value) &&
      (!to.value || r.ngay_nhap <= to.value) &&
      normalize(
        [r.ma_lo, r.nha_cung_cap, r.xuat_xu, r.loai_ca_phe].join(" "),
      ).includes(q),
  );
});
const summary = computed(() => ({
  kg: filtered.value.reduce((sum, r) => sum + Number(r.khoi_luong_kg), 0),
  cost: filtered.value.reduce((sum, r) => sum + Number(r.thanh_tien), 0),
  suppliers: new Set(filtered.value.map((r) => r.nha_cung_cap.toLowerCase()))
    .size,
}));
const subtotal = computed(() => {
  const { khoi_luong_kg, don_gia_kg } = form.value;
  return Math.round((Math.round(khoi_luong_kg * 1000) * don_gia_kg) / 1000);
});
function reset() {
  search.value = from.value = to.value = "";
  cancelled.value = false;
}
async function load() {
  loading.value = true;
  error.value = "";
  try {
    rows.value = await freshLots();
  } catch (e) {
    error.value = e.response?.status === 404
      ? "Máy chủ chưa có chức năng nhập cà phê tươi. Hãy khởi động lại backend rồi chọn Làm mới."
      : errorText(e);
  } finally {
    loading.value = false;
  }
}
function openLot(action, item) {
  mode.value = action;
  notice.value = formError.value = "";
  form.value = item
    ? { ...item, khoi_luong_kg: Number(item.khoi_luong_kg) }
    : {
        ma_lo: "",
        nha_cung_cap: "",
        lien_he: "",
        xuat_xu: "",
        loai_ca_phe: "",
        ngay_nhap: today(),
        khoi_luong_kg: "",
        don_gia_kg: "",
        ghi_chu: "",
      };
}
function close() {
  if (!saving.value) form.value = null;
}
async function save() {
  if (saving.value) return;
  const lot = form.value;
  saving.value = true;
  formError.value = "";
  try {
    if (mode.value === "cancel") {
      await cancelFreshLot(lot.id, lot.phien_ban);
      notice.value = "Đã hủy phiếu " + lot.ma_lo + ".";
    } else {
      const {
        ma_lo,
        nha_cung_cap,
        lien_he,
        xuat_xu,
        loai_ca_phe,
        ngay_nhap,
        khoi_luong_kg,
        don_gia_kg,
        ghi_chu,
        phien_ban,
      } = lot;
      const body = {
        ma_lo,
        nha_cung_cap,
        lien_he,
        xuat_xu,
        loai_ca_phe,
        ngay_nhap,
        khoi_luong_kg,
        don_gia_kg,
        ghi_chu,
        phien_ban,
      };
      if (lot.id) await editFreshLot(lot.id, body);
      else await createFreshLot(body);
      notice.value = "Đã lưu lô " + ma_lo.toUpperCase() + ".";
      reset();
    }
    form.value = null;
    await load();
  } catch (e) {
    formError.value = errorText(e);
  } finally {
    saving.value = false;
  }
}
onMounted(load);
</script>

<template>
  <section class="fresh">
    <div class="admin-section-heading">
      <div>
        <h2>Nguồn nhập cà phê tươi</h2>
        <p class="admin-hint">
          Mỗi phiếu ghi nhận một lô theo nơi trồng. Khối lượng nhập không cộng
          vào tồn kho đóng gói.
        </p>
      </div>
      <button class="admin-btn dark" @click="openLot('edit')">
        <Plus :size="16" />Tạo phiếu nhập
      </button>
    </div>
    <p v-if="error" class="admin-alert danger" role="alert">{{ error }}</p>
    <p v-if="notice" class="admin-alert success" role="status">{{ notice }}</p>
    <div class="admin-panel admin-filter-row">
      <input
        v-model="search"
        type="search"
        class="admin-input"
        aria-label="Tìm lô nhập"
        placeholder="Mã lô, nhà cung cấp, xuất xứ, loại cà phê"
      />
      <label
        >Từ ngày<input type="date" v-model="from" :max="to || today()"
      /></label>
      <label
        >Đến ngày<input type="date" v-model="to" :min="from" :max="today()"
      /></label>
      <select
        v-model="cancelled"
        class="admin-select"
        aria-label="Trạng thái phiếu"
      >
        <option :value="false">Đã nhập</option>
        <option :value="true">Đã hủy</option>
      </select>
      <button
        class="admin-btn outline"
        :disabled="loading"
        @click="
          reset();
          load();
        "
      >
        <RefreshCw :size="15" />Làm mới
      </button>
    </div>
    <p v-if="from && to && from > to" role="alert" class="admin-alert danger">
      Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.
    </p>
    <div v-if="!cancelled" class="admin-kpi-grid">
      <div class="admin-kpi">
        <div class="admin-kpi-title">Lô đã nhập</div>
        <strong>{{ filtered.length }}</strong>
      </div>
      <div class="admin-kpi">
        <div class="admin-kpi-title">Nhà cung cấp</div>
        <strong>{{ summary.suppliers }}</strong>
      </div>
      <div class="admin-kpi">
        <div class="admin-kpi-title">Khối lượng nhập</div>
        <strong>{{ number(summary.kg) }} kg</strong>
      </div>
      <div class="admin-kpi">
        <div class="admin-kpi-title">Tổng tiền nhập</div>
        <strong>{{ money(summary.cost) }}</strong>
      </div>
    </div>
    <div class="admin-panel admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Mã lô / Ngày nhập</th>
            <th>Nhà cung cấp</th>
            <th>Xuất xứ / Loại</th>
            <th>Khối lượng</th>
            <th>Đơn giá/kg</th>
            <th>Thành tiền</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filtered" :key="row.id">
            <td>
              <strong>{{ row.ma_lo }}</strong
              ><small>{{ date(row.ngay_nhap) }}</small>
            </td>
            <td>
              {{ row.nha_cung_cap }}<small>{{ row.lien_he }}</small>
            </td>
            <td>
              {{ row.xuat_xu }}<small>{{ row.loai_ca_phe }}</small>
            </td>
            <td>{{ number(row.khoi_luong_kg) }} kg</td>
            <td>{{ money(row.don_gia_kg) }}</td>
            <td>
              <strong>{{ money(row.thanh_tien) }}</strong>
            </td>
            <td>
              <button class="admin-link" @click="openLot('view', row)">
                Chi tiết
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!filtered.length && !error" class="admin-empty">
        <Sprout :size="28" />
        <p>
          {{
            loading
              ? "Đang tải…"
              : rows.length || cancelled
                ? "Không có lô phù hợp."
                : "Chưa có lô cà phê tươi. Tạo phiếu nhập đầu tiên để theo dõi nguồn hàng."
          }}
        </p>
      </div>
    </div>

    <div
      v-if="form"
      class="admin-modal-backdrop"
      @click.self="close"
      @keydown.esc="close"
    >
      <form
        class="admin-modal admin-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lot-title"
        @submit.prevent="mode !== 'view' && save()"
      >
        <div class="admin-section-heading">
          <h2 id="lot-title">
            {{
              mode === "cancel"
                ? "Hủy phiếu nhập"
                : mode === "view"
                  ? "Chi tiết lô " + form.ma_lo
                  : form.id
                    ? "Sửa phiếu nhập"
                    : "Tạo phiếu nhập"
            }}
          </h2>
          <button
            class="admin-link"
            type="button"
            :disabled="saving"
            @click="close"
          >
            Đóng
          </button>
        </div>
        <template v-if="mode === 'edit'">
          <div class="admin-form-grid">
            <label
              >Mã lô *<input
                v-model.trim="form.ma_lo"
                placeholder="VD: DL-001"
                required
                maxlength="40"
            /></label>
            <label
              >Ngày nhập *<input
                type="date"
                v-model="form.ngay_nhap"
                :max="today()"
                required
            /></label>
            <label
              >Nhà cung cấp *<input
                v-model.trim="form.nha_cung_cap"
                list="supplier-options"
                maxlength="150"
                required
                placeholder="Tên nông hộ, hợp tác xã hoặc công ty"
            /></label>
            <datalist id="supplier-options">
              <option v-for="name in suppliers" :key="name" :value="name" />
            </datalist>
            <label
              >Liên hệ<input
                v-model.trim="form.lien_he"
                maxlength="100"
                placeholder="Số điện thoại hoặc email"
            /></label>
            <label
              >Xuất xứ *<input
                v-model.trim="form.xuat_xu"
                maxlength="200"
                required
                placeholder="VD: Cầu Đất, Đà Lạt, Lâm Đồng"
            /></label>
            <label
              >Loại cà phê *<input
                v-model.trim="form.loai_ca_phe"
                list="coffee-types"
                maxlength="80"
                required
                placeholder="VD: Arabica"
            /></label>
            <datalist id="coffee-types">
              <option value="Arabica" />
              <option value="Robusta" />
              <option value="Liberica" />
              <option value="Excelsa" />
            </datalist>
            <label
              >Khối lượng (kg) *<input
                type="number"
                v-model.number="form.khoi_luong_kg"
                min="0.001"
                step="0.001"
                max="9999999.999"
                required
            /></label>
            <label
              >Đơn giá (đ/kg) *<input
                type="number"
                v-model.number="form.don_gia_kg"
                min="0"
                step="1"
                max="100000000"
                required
            /></label>
            <label class="note"
              >Ghi chú<textarea
                v-model.trim="form.ghi_chu"
                rows="2"
                maxlength="500"
                placeholder="Chất lượng quả, ngày thu hoạch, chứng từ…"
              />
            </label>
          </div>
          <div class="total">
            Thành tiền <strong>{{ money(subtotal) }}</strong>
          </div>
        </template>
        <p v-else-if="mode === 'cancel'">
          Hủy phiếu <strong>{{ form.ma_lo }}</strong> của
          {{ form.nha_cung_cap }}? Phiếu vẫn được lưu trong mục Đã hủy và sẽ bị
          loại khỏi tổng nhập. Không thể hoàn tác.
        </p>
        <dl v-else class="admin-detail-grid">
          <dt>Ngày nhập</dt>
          <dd>
            {{ date(form.ngay_nhap) }} ·
            {{ form.da_huy ? "Đã hủy" : "Đã nhập" }}
          </dd>
          <dt>Nhà cung cấp</dt>
          <dd>{{ form.nha_cung_cap }}</dd>
          <dt>Liên hệ</dt>
          <dd>{{ form.lien_he || "—" }}</dd>
          <dt>Xuất xứ</dt>
          <dd>{{ form.xuat_xu }}</dd>
          <dt>Loại cà phê</dt>
          <dd>{{ form.loai_ca_phe }}</dd>
          <dt>Thành tiền</dt>
          <dd>
            {{ number(form.khoi_luong_kg) }} kg ×
            {{ money(form.don_gia_kg) }}/kg =
            <strong>{{ money(form.thanh_tien) }}</strong>
          </dd>
          <dt>Người nhập</dt>
          <dd>{{ form.ten_nguoi_nhap }}</dd>
          <dt>Cập nhật gần nhất</dt>
          <dd>
            {{ form.ten_nguoi_cap_nhat }} ·
            {{ new Date(form.ngay_cap_nhat).toLocaleString("vi-VN") }}
          </dd>
          <dt>Ghi chú</dt>
          <dd>{{ form.ghi_chu || "—" }}</dd>
        </dl>
        <p v-if="formError" class="admin-alert danger" role="alert">
          {{ formError }}
        </p>
        <div v-if="!form.da_huy" class="actions">
          <template v-if="mode === 'view'">
            <button
              v-if="auth.isAdmin"
              class="admin-btn danger"
              type="button"
              @click="mode = 'cancel'"
            >
              Hủy phiếu
            </button>
            <button class="admin-btn dark" type="button" @click="mode = 'edit'">
              Sửa phiếu
            </button>
          </template>
          <button
            v-else
            type="submit"
            class="admin-btn"
            :class="mode === 'cancel' ? 'danger' : 'dark'"
            :disabled="saving"
          >
            {{
              saving
                ? "Đang lưu…"
                : mode === "cancel"
                  ? "Xác nhận hủy"
                  : "Lưu phiếu nhập"
            }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.fresh {
  display: grid;
  gap: 18px;
  min-width: 0;
}
.admin-section-heading {
  margin-bottom: 0;
  flex-wrap: wrap;
}
.admin-hint {
  margin: 6px 0 0;
}
.admin-kpi strong,
dd {
  overflow-wrap: anywhere;
  margin: 0;
}
.admin-filter-row .admin-input {
  min-width: min(100%, 290px);
}
.admin-empty svg {
  color: #8b6137;
  margin: 0 auto 10px;
}
.note {
  grid-column: 1 / -1;
}
.actions,
.total {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.total {
  padding: 14px;
  background: #f7f5f1;
  justify-content: space-between;
}
.admin-table {
  min-width: 850px;
}
@media (max-width: 600px) {
  .admin-detail-grid {
    grid-template-columns: 1fr;
    gap: 6px;
  }
  dt {
    color: #70685e;
    margin-top: 6px;
  }
}
</style>
