<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowRight,
  ShoppingBag,
  Check,
  ShieldCheck,
  Minus,
  Plus,
} from "lucide-vue-next";
import { getProduct, productImage } from "../api/products";
import { formatVND, productTypeLabel } from "../format";
import { errorText } from "../api/axios";
import { useCartStore } from "../stores/cart";
const route = useRoute(),
  router = useRouter(),
  cart = useCartStore();
const product = ref(null),
  loading = ref(true),
  error = ref(""),
  notice = ref(""),
  selectedVariant = ref(null),
  selectedOptions = ref({}),
  quantity = ref(1),
  adding = ref(false);
const variants = computed(() => product.value?.bien_the || []);
const isGround = computed(() => product.value?.la_ca_phe_bot === true);
const grindOptions = [
  { value: "COARSE", label: "Xay thô" },
  { value: "MEDIUM", label: "Xay vừa" },
  { value: "FINE", label: "Xay mịn" },
];
const selectedGrind = ref("");
const visibleVariants = computed(() =>
  isGround.value
    ? variants.value.filter((v) => v.do_xay === selectedGrind.value)
    : variants.value,
);
function hasGrind(grade) {
  return variants.value.some((v) => v.do_xay === grade);
}
function chooseGrind(grade) {
  if (!hasGrind(grade)) return;
  const before = selectedVariant.value;
  selectedGrind.value = grade;
  const rows = visibleVariants.value;
  selectedVariant.value =
    rows.find(
      (v) =>
        v.khoi_luong_gram === before?.khoi_luong_gram &&
        v.loai_hat === before?.loai_hat,
    ) ||
    rows.find((v) => Number(v.so_luong_ton) > 0) ||
    rows[0] ||
    null;
  notice.value = "";
  error.value = "";
}
function variantLabel(v) {
  const name = String(v.ten_bien_the || "").replace(
    /\s*[·|–—-]\s*(COARSE|MEDIUM|FINE)\s*$/i,
    "",
  );
  return v.khoi_luong_gram && !name.includes(String(v.khoi_luong_gram))
    ? `${name} · ${v.khoi_luong_gram}g`
    : name;
}
const groups = computed(() => product.value?.nhom_tuy_chon || []);
const price = computed(() => {
  let amount = Number(selectedVariant.value?.gia_ban || 0);
  for (const g of groups.value) {
    for (const o of g.gia_tri || []) {
      if (
        (selectedOptions.value[g.ma_nhom_tuy_chon] || []).includes(
          o.ma_tuy_chon,
        )
      )
        amount += Number(o.gia_them || 0);
    }
  }
  return amount;
});
const stock = computed(() => selectedVariant.value?.so_luong_ton);
const soldOut = computed(
  () =>
    product.value?.loai_san_pham === "DONG_GOI" &&
    Number(stock.value ?? 0) < quantity.value,
);
const image = computed(() =>
  productImage(
    product.value?.hinh_anh?.[0]?.duong_dan_anh,
    product.value?.loai_san_pham,
  ),
);
async function load() {
  loading.value = true;
  error.value = "";
  try {
    product.value = await getProduct(route.params.id);
    selectedGrind.value = "";
    selectedVariant.value = null;
    selectedOptions.value = {};
    quantity.value = 1;
    notice.value = "";
    if (isGround.value) {
      const preferred =
        variants.value.find(
          (v) =>
            grindOptions.some((g) => g.value === v.do_xay) &&
            Number(v.so_luong_ton) > 0,
        ) ||
        variants.value.find((v) =>
          grindOptions.some((g) => g.value === v.do_xay),
        );
      if (preferred) {
        selectedGrind.value = preferred.do_xay;
        selectedVariant.value = preferred;
      }
    } else {
      selectedVariant.value = variants.value[0] || null;
    }
    groups.value.forEach((g) => {
      selectedOptions.value[g.ma_nhom_tuy_chon] =
        g.bat_buoc_chon && g.gia_tri?.length ? [g.gia_tri[0].ma_tuy_chon] : [];
    });
  } catch (e) {
    error.value = errorText(e);
  } finally {
    loading.value = false;
  }
}
function selectOption(g, o) {
  const id = g.ma_nhom_tuy_chon,
    current = selectedOptions.value[id] || [];
  if (g.cho_chon_nhieu) {
    selectedOptions.value[id] = current.includes(o.ma_tuy_chon)
      ? current.filter((x) => x !== o.ma_tuy_chon)
      : [...current, o.ma_tuy_chon];
  } else {
    selectedOptions.value[id] = [o.ma_tuy_chon];
  }
}
async function addCart() {
  if (!selectedVariant.value || soldOut.value || adding.value) return;
  adding.value = true;
  error.value = "";
  notice.value = "";
  try {
    await cart.add({
      ma_bien_the: selectedVariant.value.ma_bien_the,
      so_luong: quantity.value,
      tuy_chon_da_chon: Object.values(selectedOptions.value).flat(),
      ghi_chu: null,
    });
    notice.value = "Đã thêm vào giỏ hàng.";
  } catch (e) {
    error.value = errorText(e);
  } finally {
    adding.value = false;
  }
}
onMounted(load);
watch(() => route.params.id, load);
</script>
<template>
  <div class="container">
    <div class="breadcrumb">
      <RouterLink to="/">Trang chủ</RouterLink><span>/</span
      ><RouterLink to="/menu">Thực đơn</RouterLink><span>/</span
      ><span>{{ product?.ten_san_pham || "Chi tiết" }}</span>
    </div>
    <div v-if="loading" class="busy">Đang tải sản phẩm...</div>
    <div v-else-if="error && !product" class="notice notice-error">
      {{ error }}
    </div>
    <div v-else-if="product" class="product-detail">
      <div class="detail-image">
        <img
          :src="image"
          :alt="product.ten_san_pham"
          @error="
            (e) => (e.target.src = productImage(null, product.loai_san_pham))
          "
        />
      </div>
      <div class="detail-info">
        <span class="eyebrow"
          >{{ productTypeLabel(product.loai_san_pham) }} / COFFESHOP</span
        >
        <h1>{{ product.ten_san_pham }}</h1>
        <p class="muted" style="font-size: 12px">{{ product.ten_danh_muc }}</p>
        <p class="detail-price">
          {{ selectedVariant ? formatVND(price) : "Chưa có quy cách phù hợp" }}
        </p>
        <p class="detail-description">
          {{
            product.mo_ta ||
            "Khám phá hương vị cà phê được chọn lọc với nhiều quy cách và tùy chọn phù hợp với sở thích của bạn."
          }}
        </p>
        <template v-if="isGround">
          <p class="option-title">ĐỘ XAY CÀ PHÊ</p>
          <div class="choice-list" role="group" aria-label="Chọn độ xay">
            <button
              v-for="g in grindOptions"
              :key="g.value"
              type="button"
              class="choice"
              :class="{ active: selectedGrind === g.value }"
              :disabled="!hasGrind(g.value) || adding"
              :aria-pressed="selectedGrind === g.value"
              @click="chooseGrind(g.value)"
            >
              {{ g.value }} · {{ g.label }}
            </button>
          </div>
          <p
            v-if="!selectedVariant"
            class="muted"
            style="font-size: 13px; margin-top: 10px"
          >
            Sản phẩm chưa có biến thể độ xay phù hợp.
          </p>
        </template>
        <template v-if="visibleVariants.length"
          ><p class="option-title">
            {{ isGround ? "CHỌN KHỐI LƯỢNG" : "CHỌN QUY CÁCH / KÍCH THƯỚC" }}
          </p>
          <div class="choice-list">
            <button
              v-for="variant in visibleVariants"
              :key="variant.ma_bien_the"
              type="button"
              class="choice"
              :class="{
                active: selectedVariant?.ma_bien_the === variant.ma_bien_the,
              }"
              :disabled="adding"
              @click="
                selectedVariant = variant;
                notice = '';
                error = '';
              "
            >
              {{ variantLabel(variant)
              }}<span v-if="isGround"> · {{ formatVND(variant.gia_ban) }}</span>
            </button>
          </div></template
        >
        <div v-for="g in groups" :key="g.ma_nhom_tuy_chon">
          <p class="option-title">
            {{ g.ten_nhom.toUpperCase() }}
            <span v-if="g.bat_buoc_chon" class="muted">Bắt buộc</span>
          </p>
          <div class="choice-list">
            <button
              v-for="o in g.gia_tri"
              :key="o.ma_tuy_chon"
              class="choice"
              :class="{
                active: (selectedOptions[g.ma_nhom_tuy_chon] || []).includes(
                  o.ma_tuy_chon,
                ),
              }"
              @click="selectOption(g, o)"
            >
              {{ o.ten_tuy_chon }}
              <span v-if="Number(o.gia_them)"
                >(+{{ formatVND(o.gia_them) }})</span
              >
            </button>
          </div>
        </div>
        <p class="option-title">SỐ LƯỢNG</p>
        <div class="quantity-picker">
          <button
            aria-label="Giảm số lượng"
            @click="quantity = Math.max(1, quantity - 1)"
          >
            <Minus :size="15" /></button
          ><span>{{ quantity }}</span
          ><button
            aria-label="Tăng số lượng"
            @click="quantity = Math.min(99, quantity + 1)"
          >
            <Plus :size="15" />
          </button>
        </div>
        <p
          v-if="selectedVariant && soldOut"
          class="notice notice-error"
          style="margin-top: 15px"
        >
          Không đủ tồn kho cho số lượng đã chọn. Còn {{ stock || 0 }} sản phẩm.
        </p>
        <div
          v-if="notice"
          class="notice notice-success"
          style="margin-top: 15px"
        >
          {{ notice }}
          <RouterLink to="/cart"
            ><b><u>Xem giỏ hàng</u></b></RouterLink
          >
        </div>
        <div v-if="error" class="notice notice-error" style="margin-top: 15px">
          {{ error }}
        </div>
        <div class="buy-row">
          <button
            class="btn btn-dark"
            :disabled="adding || !selectedVariant || soldOut"
            @click="addCart"
          >
            <ShoppingBag :size="17" />
            {{
              adding
                ? "ĐANG THÊM..."
                : `THÊM GIỎ • ${formatVND(price * quantity)}`
            }}</button
          ><RouterLink to="/cart" class="btn btn-light"
            >XEM GIỎ <ArrowRight :size="16"
          /></RouterLink>
        </div>
        <div class="detail-meta">
          <span
            ><Check
              :size="15"
              style="display: inline; vertical-align: middle"
            />
            Giá và tùy chọn được xác nhận bởi Backend</span
          ><span
            ><ShieldCheck
              :size="15"
              style="display: inline; vertical-align: middle"
            />
            Đồ uống giao nội thành; cà phê đóng gói hỗ trợ nhiều tỉnh
            thành</span
          >
        </div>
      </div>
    </div>
  </div>
</template>
