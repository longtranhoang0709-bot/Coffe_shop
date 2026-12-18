<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Truck,
  Store,
  PackageCheck,
  CreditCard,
  CheckCircle2,
} from "lucide-vue-next";
import { useAuthStore } from "../stores/auth";
import { useCartStore } from "../stores/cart";
import { listAddresses, editAddress } from "../api/user";
import {
  listDeliveryZones,
  getDeliveryMapConfig,
  findAddressOnMap,
  reverseAddressOnMap,
} from "../api/shipping";
import { previewOrder, createOrder } from "../api/order";
import {
  checkVnpayConfig,
  startVnpayPayment,
  paymentIdentity,
  setPaymentContext,
  toSafeSandboxUrl,
} from "../api/payment";
import { errorText } from "../api/axios";
import { formatVND } from "../format";
import DeliveryMap from "../components/DeliveryMap.vue";
import AddressSelect from "../components/AddressSelect.vue";
import CouponSelect from "../components/CouponSelect.vue";
import { loadCatalog, matchGeocoded } from "../address/catalog";

const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const initializing = ref(true);
const error = ref("");
const zonesError = ref("");
const busy = ref(false);
const quoting = ref(false);
const zones = ref([]);
const mapConfig = ref({ configured: false });
const selectedPoint = ref(null);
const geocoding = ref(false);
const savingPin = ref(false);
const mapMessage = ref("");
const mapCandidates = ref([]);
const catalog = ref([]);
const manualCity = ref("");
const manualWard = ref("");
const addresses = ref([]);
const quote = ref(null);
const method = ref("GIAO_TAN_NOI");
const paymentMethod = ref("COD");
const addressMode = ref("manual");
const selectedAddressId = ref("");
const couponCode = ref("");
const receiverName = ref("");
const receiverPhone = ref("");
const addressDetail = ref("");
const notes = ref("");
const accepted = ref(false);

const isLoggedIn = computed(() => auth.loggedIn);
const containsDrink = computed(() =>
  cart.items.some((item) => item.loai_san_pham === "DO_UONG"),
);
const containsPacked = computed(() =>
  cart.items.some((item) => item.loai_san_pham === "DONG_GOI"),
);
const isDelivery = computed(() => method.value === "GIAO_TAN_NOI");
const selectedAddress = computed(
  () =>
    addresses.value.find(
      (a) => String(a.ma_dia_chi) === selectedAddressId.value,
    ) || null,
);
function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
function cityKey(value) {
  const v = normalize(value);
  return /^(tp hcm|tphcm|hcm|sai gon|saigon|ho chi minh|ho chi minh city|tp ho chi minh|thanh pho ho chi minh)$/.test(
    v,
  )
    ? "ho chi minh"
    : v
        .replace(/^(tinh|thanh pho|tp)\s+/, "")
        .replace(/\s+(province|city)$/, "");
}
function wardKey(value) {
  return normalize(value)
    .replace(/^(phuong|xa|thi tran)\s+/, "")
    .replace(/\s+quan\s+\d+$/, "");
}
function mapDistanceKm() {
  const from = mapConfig.value?.shop,
    to = selectedPoint.value;
  if (!mapConfig.value?.configured || !from || !to) return null;
  const rad = (x) => (x * Math.PI) / 180;
  const a =
    Math.sin(rad(to.lat - from.lat) / 2) ** 2 +
    Math.cos(rad(from.lat)) *
      Math.cos(rad(to.lat)) *
      Math.sin(rad(to.lng - from.lng) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
const mapInsideRadius = computed(() => {
  const dist = mapDistanceKm();
  return dist !== null && dist <= Number(mapConfig.value?.radius_km);
});
const addressCity = computed(() =>
  addressMode.value === "saved"
    ? selectedAddress.value?.tinh_thanh
    : manualCity.value,
);
const addressWard = computed(() =>
  addressMode.value === "saved"
    ? selectedAddress.value?.phuong_xa
    : manualWard.value,
);
const enabled = (v) => v === true || Number(v) === 1;
function zoneRank(zone) {
  if (zone.dang_ap_dung != null && !enabled(zone.dang_ap_dung)) return 0;
  if (
    !addressCity.value?.trim() ||
    !addressWard.value?.trim() ||
    !wardKey(addressWard.value)
  )
    return 0;
  if (cityKey(zone.tinh_thanh) !== cityKey(addressCity.value)) return 0;
  const drink = enabled(zone.cho_giao_do_uong),
    packed = enabled(zone.cho_giao_dong_goi);
  if ((containsDrink.value && !drink) || (containsPacked.value && !packed))
    return 0;
  const broad = String(zone.phuong_xa).trim() === "*";
  const local =
    cityKey(addressCity.value) === "ho chi minh" && mapInsideRadius.value;
  if ((containsDrink.value || (broad && drink)) && !local) return 0;
  if (!broad && wardKey(zone.phuong_xa) !== wardKey(addressWard.value))
    return 0;
  return broad ? (drink ? 2 : 1) : 3;
}
const compatibleZones = computed(() =>
  zones.value
    .filter((z) => zoneRank(z))
    .sort(
      (a, b) =>
        zoneRank(b) - zoneRank(a) ||
        Number(a.phi_giao_hang) - Number(b.phi_giao_hang) ||
        Number(a.ma_khu_vuc) - Number(b.ma_khu_vuc),
    ),
);
const selectedZone = computed(() => compatibleZones.value[0] || null);
const deliveryProblem = computed(() => {
  if (!addressCity.value?.trim() || !addressWard.value?.trim())
    return "Vui lòng nhập đầy đủ tỉnh/thành và phường/xã.";
  if (containsDrink.value && cityKey(addressCity.value) !== "ho chi minh")
    return "Đồ uống không giao ngoại tỉnh. Hãy tách đơn cà phê hạt/bột hoặc nhận tại quán.";
  if (containsDrink.value && !mapConfig.value?.configured)
    return "Quán chưa cấu hình vùng giao đồ uống.";
  if (containsDrink.value && !selectedPoint.value)
    return "Chọn ghim đúng địa chỉ nhận hàng để kiểm tra bán kính giao đồ uống.";
  if (containsDrink.value && !mapInsideRadius.value)
    return "Ngoài bán kính giao đồ uống. Hãy tách đơn cà phê hạt/bột hoặc nhận tại quán.";
  return "Quán chưa có vùng giao phù hợp với địa chỉ và sản phẩm này.";
});
const selectedContact = computed(() =>
  isDelivery.value && addressMode.value === "saved"
    ? selectedAddress.value
    : null,
);
const displayedName = computed(
  () => selectedContact.value?.ten_nguoi_nhan || receiverName.value,
);
const displayedPhone = computed(
  () => selectedContact.value?.sdt_nguoi_nhan || receiverPhone.value,
);

function initialContact() {
  if (!receiverName.value && auth.user?.ho_ten)
    receiverName.value = auth.user.ho_ten;
  if (
    !receiverPhone.value &&
    (auth.user?.so_dien_thoai || auth.user?.so_dien_tho)
  ) {
    receiverPhone.value = auth.user.so_dien_thoai || auth.user.so_dien_tho;
  }
}
function draft() {
  const data = { hinh_thuc_nhan: method.value };
  const trimmedCoupon = couponCode.value.trim().toUpperCase();
  if (trimmedCoupon) data.ma_code = trimmedCoupon;
  const trimmedNotes = notes.value.trim();
  if (trimmedNotes) data.ghi_chu = trimmedNotes;
  if (isDelivery.value) {
    data.ma_khu_vuc = selectedZone.value
      ? Number(selectedZone.value.ma_khu_vuc)
      : null;
    if (addressMode.value === "saved" && selectedAddress.value) {
      data.ma_dia_chi = Number(selectedAddressId.value);
    } else {
      data.tinh_thanh = manualCity.value.trim();
      data.phuong_xa = manualWard.value.trim();
      data.dia_chi_giao_hang = addressDetail.value.trim();
      data.ten_nguoi_nhan = receiverName.value.trim();
      data.sdt_nguoi_nhan = receiverPhone.value.trim();
    }
    if (selectedPoint.value) {
      data.vi_do_giao = selectedPoint.value.lat;
      data.kinh_do_giao = selectedPoint.value.lng;
    }
  } else {
    data.ten_nguoi_nhan = receiverName.value.trim();
    data.sdt_nguoi_nhan = receiverPhone.value.trim();
  }
  return data;
}
const quoteSignature = computed(() =>
  JSON.stringify({
    data: draft(),
    payment: paymentMethod.value,
    cart: cart.items.map((i) => [
      i.ma_chi_tiet_gio,
      i.so_luong,
      i.thanh_tien,
      i.tuy_chon_da_chon,
    ]),
  }),
);
watch(
  quoteSignature,
  () => {
    quote.value = null;
    accepted.value = false;
    error.value = "";
  },
  { flush: "sync" },
);
watch(method, (value) => {
  paymentMethod.value = value === "GIAO_TAN_NOI" ? "COD" : "TIEN_MAT";
  requestVersion++;
});
let requestVersion = 0;
let applyingAddress = false;
let manualPoint = null;
function pointOf(a) {
  if (
    a?.vi_do == null ||
    a?.kinh_do == null ||
    a.vi_do === "" ||
    a.kinh_do === ""
  )
    return null;
  const lat = Number(a.vi_do),
    lng = Number(a.kinh_do);
  return Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
    ? { lat, lng }
    : null;
}
watch(
  [addressMode, selectedAddressId],
  () => {
    requestVersion++;
    selectedPoint.value =
      addressMode.value === "saved"
        ? pointOf(selectedAddress.value)
        : manualPoint;
    mapMessage.value = "";
    mapCandidates.value = [];
  },
  { flush: "sync" },
);
watch(
  [manualCity, manualWard, addressDetail],
  (now, old) => {
    if (!applyingAddress) {
      requestVersion++;
      mapCandidates.value = [];
      // Điền các trường còn thiếu sau khi GPS tra được một phần không làm mất ghim.
      if (now.some((v, i) => old[i] && v !== old[i])) {
        manualPoint = null;
        if (addressMode.value === "manual") selectedPoint.value = null;
        mapMessage.value =
          "Đã đổi địa chỉ. Hãy kiểm tra lại ghim nếu giao đồ uống.";
      }
    }
  },
  { flush: "sync" },
);
function applyPoint(point) {
  requestVersion++;
  selectedPoint.value = point;
  mapCandidates.value = [];
  if (addressMode.value === "manual") manualPoint = point;
  mapMessage.value =
    "Đã chọn ghim. Vui lòng kiểm tra địa chỉ chữ khớp với vị trí giao.";
}
async function deviceAddress(point) {
  if (addressMode.value === "saved") {
    if (
      !window.confirm(
        "Dùng vị trí này làm địa chỉ giao khác? Địa chỉ đã lưu sẽ không bị thay đổi.",
      )
    )
      return;
    receiverName.value = displayedName.value;
    receiverPhone.value = displayedPhone.value;
    addressMode.value = "manual";
  }
  applyingAddress = true;
  manualCity.value = "";
  manualWard.value = "";
  addressDetail.value = "";
  applyingAddress = false;
  applyPoint(point);
  const version = ++requestVersion;
  geocoding.value = true;
  try {
    const a = await reverseAddressOnMap(point);
    if (version !== requestVersion) return;
    if (!catalog.value.length) {
      try {
        catalog.value = await loadCatalog();
      } catch {}
    }
    if (version !== requestVersion) return;
    const matched = catalog.value.length
      ? matchGeocoded(catalog.value, a)
      : {
          city: a.tinh_thanh || "",
          ward: a.phuong_xa || "",
          street: a.dia_chi_giao_hang || "",
        };
    applyingAddress = true;
    manualCity.value = matched.city;
    manualWard.value = matched.ward;
    addressDetail.value = matched.street;
    applyingAddress = false;
    mapMessage.value =
      (manualCity.value && manualWard.value && addressDetail.value
        ? "Đã tự điền địa chỉ gần đúng."
        : "Đã điền phần địa chỉ xác định được. Vui lòng chọn các trường còn thiếu.") +
      " Kiểm tra số nhà, tên đường trước khi đặt. " +
      (a.label || "");
  } catch (e) {
    if (version === requestVersion)
      mapMessage.value = errorText(e) + " Bạn có thể nhập địa chỉ thủ công.";
  } finally {
    geocoding.value = false;
  }
}
async function locateAddress() {
  const a = addressMode.value === "saved" ? selectedAddress.value : null;
  if (a && pointOf(a)) {
    applyPoint(pointOf(a));
    mapMessage.value =
      "Đã hiển thị tọa độ được lưu cùng địa chỉ. Hãy kiểm tra ghim.";
    return;
  }
  const street = a?.dia_chi_chi_tiet || addressDetail.value.trim();
  const ward = a?.phuong_xa || manualWard.value.trim();
  const city = a?.tinh_thanh || manualCity.value.trim();
  if (!street || !city) {
    mapMessage.value = "Vui lòng nhập địa chỉ trước khi tìm.";
    return;
  }
  if (mapConfig.value.geocoder_configured === false) {
    mapMessage.value =
      "Chưa cấu hình dịch vụ tra địa chỉ. Quán cần thêm GEOAPIFY_API_KEY hoặc GEOCODER_BASE_URL vào Backend.";
    return;
  }
  if (
    !window.confirm(
      "Gửi địa chỉ giao hàng (không kèm tên hoặc số điện thoại) tới dịch vụ định vị " +
        (mapConfig.value.geocoder_provider || "của quán") +
        " để tìm ghim?",
    )
  )
    return;
  const version = ++requestVersion;
  geocoding.value = true;
  mapMessage.value = "";
  try {
    // Chi gui dia chi toi dich vu ban do khi khach BAM nut nay.
    const full = [street, ward, a?.quan_huyen, city, "Việt Nam"]
      .filter(Boolean)
      .join(", ");
    let result = await findAddressOnMap(full);
    if (version !== requestVersion) return;
    // Địa chỉ trước sáp nhập có thể lưu quận/huyện cũ; thử lại không dùng cấp huyện.
    if (!result.results?.length && a?.quan_huyen)
      result = await findAddressOnMap(
        [street, ward, city, "Việt Nam"].filter(Boolean).join(", "),
      );
    if (version !== requestVersion) return;
    if (!result.results?.length) {
      mapMessage.value =
        "Không tìm thấy địa chỉ. Hãy nhấn vị trí chính xác trên bản đồ.";
      return;
    }
    mapCandidates.value = result.results;
    mapMessage.value =
      "Chọn kết quả phù hợp bên dưới, rồi kiểm tra ghim trên bản đồ.";
  } catch (e) {
    if (version === requestVersion)
      mapMessage.value =
        errorText(e) + " Bạn vẫn có thể chọn điểm thủ công trên bản đồ.";
  } finally {
    geocoding.value = false;
  }
}
function chooseMapCandidate(row) {
  applyPoint({ lat: row.lat, lng: row.lng });
  mapMessage.value =
    "Đã chọn kết quả: " + row.label + ". Hãy kiểm tra lại ghim trước khi đặt.";
}
async function persistPin() {
  if (!selectedAddress.value || !selectedPoint.value) return;
  savingPin.value = true;
  mapMessage.value = "";
  try {
    const id = selectedAddress.value.ma_dia_chi;
    const point = { ...selectedPoint.value };
    await editAddress(id, { vi_do: point.lat, kinh_do: point.lng });
    addresses.value = addresses.value.map((a) =>
      a.ma_dia_chi === id ? { ...a, vi_do: point.lat, kinh_do: point.lng } : a,
    );
    mapMessage.value =
      "Đã lưu tọa độ cho địa chỉ này. Lần sau bạn không cần chọn lại ghim.";
  } catch (e) {
    mapMessage.value = errorText(e);
  } finally {
    savingPin.value = false;
  }
}

function validate(forCreate = false) {
  if (!cart.items.length) return "Giỏ hàng trống. Hãy chọn sản phẩm trước.";
  if (!cart.cart.co_the_dat_hang)
    return "Giỏ hàng có sản phẩm không hợp lệ hoặc vượt tồn kho.";
  if (isDelivery.value) {
    if (geocoding.value || savingPin.value)
      return "Vui lòng hoàn tất tra địa chỉ trước khi đặt.";
    if (!selectedZone.value) return deliveryProblem.value;
    if (addressMode.value === "saved") {
      if (!selectedAddress.value) return "Vui lòng chọn địa chỉ đã lưu.";
    } else if (addressDetail.value.trim().length < 5) {
      return "Vui lòng nhập số nhà và tên đường (ít nhất 5 ký tự).";
    }
  }
  {
    if (displayedName.value.trim().length < 2)
      return "Vui lòng nhập tên người nhận.";
    if (!/^\+?[0-9 .()-]{9,20}$/.test(displayedPhone.value.trim()))
      return "Số điện thoại người nhận không hợp lệ.";
    if (forCreate && !accepted.value)
      return "Vui lòng xác nhận đã kiểm tra thông tin đơn hàng.";
  }
  return "";
}

async function load() {
  initializing.value = true;
  try {
    await auth.bootstrap();
    initialContact();
    const result = await Promise.allSettled([
      cart.refresh(),
      listDeliveryZones(),
      auth.loggedIn ? listAddresses() : Promise.resolve([]),
      getDeliveryMapConfig(),
    ]);
    if (result[0].status === "rejected")
      error.value = errorText(result[0].reason);
    if (result[1].status === "fulfilled") {
      zones.value = Array.isArray(result[1].value) ? result[1].value : [];
    } else {
      zonesError.value = errorText(result[1].reason);
    }
    if (result[2].status === "fulfilled") {
      addresses.value = Array.isArray(result[2].value) ? result[2].value : [];
      const current =
        addresses.value.find((a) => a.la_mac_dinh) || addresses.value[0];
      if (current) {
        selectedAddressId.value = String(current.ma_dia_chi);
        addressMode.value = "saved";
      }
    }
    if (result[3].status === "fulfilled") mapConfig.value = result[3].value;
    else
      mapMessage.value =
        "Chưa tải được cấu hình bản đồ. Vui lòng kiểm tra Backend.";
  } finally {
    initializing.value = false;
  }
}
onMounted(() => {
  load();
  loadCatalog()
    .then((v) => (catalog.value = v))
    .catch(() => {});
});

async function getQuote() {
  const issue = validate(false);
  if (issue) {
    error.value = issue;
    return;
  }
  quoting.value = true;
  error.value = "";
  try {
    const signature = quoteSignature.value;
    const result = await previewOrder(draft());
    if (signature === quoteSignature.value) quote.value = result;
  } catch (e) {
    quote.value = null;
    error.value = errorText(e);
  } finally {
    quoting.value = false;
  }
}
async function submit() {
  if (busy.value || quoting.value) return;
  const issue = validate(true);
  if (issue) {
    error.value = issue;
    return;
  }
  if (!quote.value) {
    error.value = "Vui lòng bấm “Kiểm tra tổng tiền” trước khi đặt hàng.";
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    const phone = displayedPhone.value.trim();
    const loggedIn = auth.loggedIn;
    const selectedPayment = paymentMethod.value;
    const signature = quoteSignature.value;
    const payload = { ...draft(), phuong_thuc: selectedPayment };
    if (selectedPayment === "VNPAY") {
      const total = Number(quote.value.tong_tien);
      if (!Number.isSafeInteger(total) || total < 5000 || total > 1000000000)
        throw new Error(
          "VNPay yêu cầu tổng tiền nguyên VND từ 5.000 đến 1.000.000.000 đồng.",
        );
      await checkVnpayConfig();
    }
    // Backend tu tinh lai gia, phi giao va ton kho trong transaction.
    if (signature !== quoteSignature.value)
      throw new Error(
        "Thông tin đã thay đổi. Vui lòng kiểm tra tổng tiền lại.",
      );
    const order = await createOrder(payload);
    sessionStorage.setItem(
      "coffeShopLastOrder",
      JSON.stringify({
        ma_don_hang: order.ma_don_hang,
        ma_don: order.ma_don,
        tong_tien: order.tong_tien,
        trang_thai_don: order.trang_thai_don,
        phuong_thuc: order.phuong_thuc,
        trang_thai_thanh_toan: order.trang_thai_thanh_toan,
        sdt_nguoi_nhan: phone,
      }),
    );
    cart.reset();
    if (selectedPayment === "VNPAY") {
      // Da tao don -> KHONG tao lai don neu VNPay tam thoi loi.
      setPaymentContext(order, phone, null, !loggedIn);
      try {
        const payment = await startVnpayPayment(
          paymentIdentity(order, loggedIn, phone),
        );
        setPaymentContext(order, phone, payment.ma_tham_chieu, !loggedIn);
        window.location.assign(toSafeSandboxUrl(payment.paymentUrl));
      } catch (payError) {
        // Chuyen toi trang cho thanh toan de nguoi dung thu mo lai link cho CUNG don.
        sessionStorage.setItem(
          "coffeShopPaymentStartError",
          payError.response ? errorText(payError) : payError.message,
        );
        await router.replace({ name: "payment-result" });
      }
    } else {
      router.replace({ name: "order-success" });
    }
  } catch (e) {
    quote.value = null;
    error.value = e.response ? errorText(e) : e.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="container checkout-page">
    <div class="page-top checkout-page-top">
      <span class="eyebrow">YOUR ORDER, YOUR WAY</span>
      <h1 class="display">Hoàn tất đặt hàng.</h1>
      <p>
        Thêm thông tin nhận hàng, kiểm tra tổng tiền và gửi yêu cầu đến quán.
      </p>
    </div>

    <div v-if="initializing" class="busy">
      Đang tải giỏ hàng và khu vực phục vụ...
    </div>
    <div v-else-if="!cart.items.length" class="empty-state checkout-empty">
      <h3>Chưa có sản phẩm để đặt</h3>
      <p>Hãy thêm cà phê vào giỏ để tiếp tục.</p>
      <RouterLink to="/menu" class="btn btn-dark">XEM THỰC ĐƠN</RouterLink>
    </div>
    <div v-else class="checkout-layout">
      <main class="checkout-main">
        <div
          v-if="error"
          class="notice notice-error checkout-alert"
          role="alert"
        >
          {{ error }}
        </div>
        <div
          v-if="zonesError"
          class="notice notice-error checkout-alert"
          role="alert"
        >
          Không tải được vùng giao hàng: {{ zonesError }}. Đơn tại quán hoặc
          mang đi vẫn có thể đặt.
        </div>
        <section class="checkout-panel">
          <div class="checkout-section-heading">
            <span class="checkout-step">01</span>
            <div>
              <span class="eyebrow">DELIVERY METHOD</span>
              <h2>Nhận cà phê theo cách bạn muốn.</h2>
            </div>
          </div>
          <div class="checkout-delivery-modes">
            <button
              class="checkout-mode"
              :class="{ active: method === 'GIAO_TAN_NOI' }"
              @click="method = 'GIAO_TAN_NOI'"
            >
              <Truck :size="23" /><strong>Giao tận nơi</strong
              ><small>Trong vùng phục vụ</small>
            </button>
            <button
              class="checkout-mode"
              :class="{ active: method === 'MANG_DI' }"
              @click="method = 'MANG_DI'"
            >
              <PackageCheck :size="23" /><strong>Mang đi</strong
              ><small>Nhận tại quầy</small>
            </button>
            <button
              class="checkout-mode"
              :class="{ active: method === 'TAI_QUAN' }"
              @click="method = 'TAI_QUAN'"
            >
              <Store :size="23" /><strong>Tại quán</strong
              ><small>Thưởng thức tại quán</small>
            </button>
          </div>
          <p
            v-if="isDelivery && containsDrink && containsPacked"
            class="checkout-help"
          >
            Giỏ hàng có cả đồ uống và cà phê đóng gói. Chỉ những khu vực cho
            phép giao cả hai loại mới được chọn. Nếu không có khu vực phù hợp,
            vui lòng tách đơn.
          </p>
          <p v-else-if="isDelivery && containsDrink" class="checkout-help">
            Đồ uống pha chế chỉ giao trong những khu vực nội thành quán hỗ trợ.
          </p>
          <p v-else-if="isDelivery" class="checkout-help">
            Cà phê hạt/bột được giao đến các tỉnh thành có trong danh sách phục
            vụ.
          </p>
        </section>

        <section class="checkout-panel">
          <div class="checkout-section-heading">
            <span class="checkout-step">02</span>
            <div>
              <span class="eyebrow">RECEIVER DETAILS</span>
              <h2>
                {{
                  isDelivery ? "Thông tin giao hàng." : "Thông tin người nhận."
                }}
              </h2>
            </div>
          </div>
          <template v-if="isDelivery">
            <div
              v-if="isLoggedIn && addresses.length"
              class="checkout-address-switch"
            >
              <label
                ><input v-model="addressMode" type="radio" value="saved" /> Địa
                chỉ đã lưu</label
              >
              <label
                ><input v-model="addressMode" type="radio" value="manual" />
                Nhập địa chỉ khác</label
              >
            </div>
            <div
              v-if="addressMode === 'saved' && isLoggedIn && addresses.length"
              class="field"
            >
              <label for="saved-address">Chọn địa chỉ giao hàng</label>
              <select
                id="saved-address"
                v-model="selectedAddressId"
                class="select"
              >
                <option
                  v-for="a in addresses"
                  :key="a.ma_dia_chi"
                  :value="String(a.ma_dia_chi)"
                >
                  {{ a.ten_nguoi_nhan }} · {{ a.dia_chi_chi_tiet }},
                  {{ a.phuong_xa }}, {{ a.tinh_thanh
                  }}{{ a.la_mac_dinh ? " · Mặc định" : "" }}
                </option>
              </select>
              <p v-if="selectedAddress" class="checkout-help">
                Số nhận hàng: {{ selectedAddress.sdt_nguoi_nhan }}.
                <RouterLink class="inline-link" to="/account"
                  >Quản lý địa chỉ</RouterLink
                >
              </p>
            </div>
            <div class="checkout-map-section">
              <div class="checkout-map-actions">
                <button
                  class="btn btn-light"
                  type="button"
                  :disabled="geocoding"
                  @click="locateAddress"
                >
                  {{ geocoding ? "ĐANG TÌM..." : "TÌM VỊ TRÍ TỪ ĐỊA CHỈ" }}
                </button>
                <button
                  v-if="
                    addressMode === 'saved' && selectedAddress && selectedPoint
                  "
                  class="btn btn-light"
                  type="button"
                  :disabled="savingPin"
                  @click="persistPin"
                >
                  {{ savingPin ? "ĐANG LƯU..." : "LƯU GHIM VÀO ĐỊA CHỈ" }}
                </button>
              </div>
              <p v-if="mapMessage" class="checkout-help" role="status">
                {{ mapMessage }}
              </p>
              <div v-if="mapCandidates.length" class="field">
                <label>Kết quả tra địa chỉ</label
                ><button
                  v-for="(row, i) in mapCandidates"
                  :key="i"
                  class="btn btn-light"
                  type="button"
                  @click="chooseMapCandidate(row)"
                >
                  {{ row.label || "Kết quả " + (i + 1) }}
                </button>
              </div>
              <p
                v-if="mapConfig.geocoder_configured === false"
                class="checkout-help checkout-warn"
              >
                Quán chưa cấu hình API tra địa chỉ. Vẫn có thể chọn ghim và nhập
                địa chỉ thủ công.
              </p>
              <DeliveryMap
                :key="`${addressMode}-${selectedAddressId}`"
                :model-value="selectedPoint"
                @update:model-value="applyPoint"
                @device-location="deviceAddress"
                :config="mapConfig"
                :restrict-radius="containsDrink"
                :disabled="geocoding || savingPin || busy"
              />
              <p class="checkout-help">
                Bạn có thể chọn trực tiếp điểm nhận trên bản đồ. Chỉ chọn đúng
                nơi nhận thực tế. Tra địa chỉ chỉ thực hiện khi bạn chọn tìm địa
                chỉ hoặc dùng vị trí thiết bị. Vị trí dùng cho đơn hàng; hãy
                kiểm tra lại thông tin trước khi xác nhận.
                <a
                  v-if="mapConfig.geocoder_provider === 'Geoapify'"
                  href="https://www.geoapify.com/"
                  target="_blank"
                  rel="noopener"
                  >Geocoding powered by Geoapify</a
                >.
              </p>
            </div>
            <div
              v-if="addressMode === 'manual'"
              class="form-grid checkout-form-grid"
            >
              <AddressSelect
                id-prefix="delivery"
                v-model:city="manualCity"
                v-model:ward="manualWard"
                :disabled="geocoding || busy"
              />
              <div class="field checkout-full">
                <label for="delivery-street"
                  >Số nhà, tên đường <span class="required">*</span></label
                ><input
                  id="delivery-street"
                  v-model="addressDetail"
                  class="input"
                  maxlength="255"
                  placeholder="Ví dụ: 25 đường Nguyễn Huệ"
                  autocomplete="street-address"
                />
              </div>
            </div>
            <div class="field checkout-zone-field" style="margin-top: 18px">
              <label>Khu vực giao hàng (tự xác định)</label>
              <p v-if="selectedZone" class="checkout-help">
                <strong
                  >{{ selectedZone.ten_khu_vuc }} ·
                  {{ formatVND(selectedZone.phi_giao_hang) }}</strong
                >
              </p>
              <p v-else class="checkout-help checkout-warn">
                {{ deliveryProblem }}
              </p>
              <p v-if="!containsDrink" class="checkout-help">
                Cà phê đóng gói không bắt buộc ghim bản đồ và không bị giới hạn
                bán kính đồ uống.
              </p>
            </div>
          </template>
          <div
            v-if="!isDelivery || addressMode === 'manual'"
            class="form-grid checkout-form-grid"
            style="margin-top: 18px"
          >
            <div class="field">
              <label for="receiver-name"
                >Họ tên người nhận <span class="required">*</span></label
              ><input
                id="receiver-name"
                v-model="receiverName"
                class="input"
                maxlength="150"
                autocomplete="name"
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div class="field">
              <label for="receiver-phone"
                >Số điện thoại <span class="required">*</span></label
              ><input
                id="receiver-phone"
                v-model="receiverPhone"
                class="input"
                maxlength="20"
                autocomplete="tel"
                placeholder="09xxxxxxxx"
              />
            </div>
          </div>
          <div class="field" style="margin-top: 20px">
            <label for="order-note">Ghi chú đơn hàng (không bắt buộc)</label
            ><textarea
              id="order-note"
              v-model="notes"
              class="textarea"
              maxlength="1000"
              placeholder="Ví dụ: gọi điện khi đến, vui lòng giao nhẹ tay..."
            />
          </div>
        </section>

        <section class="checkout-panel">
          <div class="checkout-section-heading">
            <span class="checkout-step">03</span>
            <div>
              <span class="eyebrow">PAYMENT</span>
              <h2>Phương thức thanh toán.</h2>
            </div>
          </div>
          <div class="checkout-payment-list">
            <label
              v-if="isDelivery"
              class="checkout-payment-option"
              :class="{ active: paymentMethod === 'COD' }"
              ><input v-model="paymentMethod" type="radio" value="COD" />
              <div>
                <strong>Thanh toán khi nhận hàng (COD)</strong
                ><small>Thanh toán cho người giao hàng sau khi nhận đơn</small>
              </div>
              <CheckCircle2 v-if="paymentMethod === 'COD'" :size="20"
            /></label>
            <label
              v-else
              class="checkout-payment-option"
              :class="{ active: paymentMethod === 'TIEN_MAT' }"
              ><input v-model="paymentMethod" type="radio" value="TIEN_MAT" />
              <div>
                <strong>Thanh toán tại quầy</strong
                ><small>Trả tiền mặt khi nhận đồ uống tại quán</small>
              </div>
              <CheckCircle2 v-if="paymentMethod === 'TIEN_MAT'" :size="20"
            /></label>
            <label
              class="checkout-payment-option"
              :class="{ active: paymentMethod === 'VNPAY' }"
              ><input
                v-model="paymentMethod"
                type="radio"
                value="VNPAY"
              /><CreditCard :size="19" />
              <div>
                <strong>VNPay Sandbox</strong
                ><small
                  >Chuyển đến cổng VNPay để thanh toán sau khi tạo đơn</small
                >
              </div>
              <span class="cs34-vnpay-label">TRỰC TUYẾN</span></label
            >
          </div>
        </section>
      </main>

      <aside class="checkout-summary">
        <span class="eyebrow">ORDER REVIEW</span>
        <h2>Đơn hàng của bạn.</h2>
        <div
          v-for="item in cart.items"
          :key="item.ma_chi_tiet_gio"
          class="checkout-summary-item"
        >
          <div>
            <strong>{{ item.ten_san_pham }}</strong
            ><small>{{ item.ten_bien_the }} · SL {{ item.so_luong }}</small
            ><small v-if="item.tuy_chon_da_chon?.length">{{
              item.tuy_chon_da_chon.map((o) => o.ten_tuy_chon).join(", ")
            }}</small>
          </div>
          <strong>{{ formatVND(item.thanh_tien) }}</strong>
        </div>
        <CouponSelect
          v-model="couponCode"
          :subtotal="cart.subtotal"
          :disabled="busy || quoting"
        />
        <div class="price-line">
          <span>Tạm tính</span
          ><strong>{{ formatVND(quote?.tam_tinh ?? cart.subtotal) }}</strong>
        </div>
        <div class="price-line">
          <span>Giảm giá</span
          ><span>{{
            quote ? `− ${formatVND(quote.tien_giam)}` : "Chưa áp dụng"
          }}</span>
        </div>
        <div class="price-line">
          <span>Phí giao hàng</span
          ><span>{{ quote ? formatVND(quote.phi_giao) : "Chưa tính" }}</span>
        </div>
        <hr class="line-divider" />
        <div class="price-line checkout-grand-total">
          <strong>Tổng thanh toán</strong
          ><strong>{{ quote ? formatVND(quote.tong_tien) : "—" }}</strong>
        </div>
        <p v-if="quote" class="notice notice-success checkout-quote-success">
          <ShieldCheck :size="17" /> Tổng tiền đã được Backend kiểm tra. Giá sẽ
          được kiểm tra lại lúc đặt.
        </p>
        <button
          class="btn btn-light btn-block"
          :disabled="quoting || busy || cart.loading || geocoding || savingPin"
          @click="getQuote"
        >
          {{ quoting ? "ĐANG KIỂM TRA..." : "KIỂM TRA TỔNG TIỀN" }}
        </button>
        <label class="checkout-consent"
          ><input v-model="accepted" type="checkbox" /> Tôi đã kiểm tra sản
          phẩm, địa chỉ và phương thức thanh toán.</label
        >
        <button
          class="btn btn-dark btn-block"
          :disabled="busy || quoting || geocoding || savingPin || !quote"
          @click="submit"
        >
          {{
            busy
              ? "ĐANG TẠO ĐƠN..."
              : paymentMethod === "VNPAY"
                ? "ĐẶT ĐƠN & THANH TOÁN VNPAY"
                : "XÁC NHẬN ĐẶT HÀNG"
          }}
          <ArrowRight :size="16" />
        </button>
        <RouterLink to="/cart" class="checkout-back-link"
          ><ArrowLeft :size="15" /> Quay lại giỏ hàng</RouterLink
        >
        <p class="checkout-footnote">
          Backend kiểm tra lại giá và tồn kho khi tạo đơn. VNPay chỉ được xác
          nhận thành công sau khi Backend nhận IPN hợp lệ.
        </p>
      </aside>
    </div>
  </div>
</template>
