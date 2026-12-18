<script setup>
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
  nextTick,
} from "vue";
import L from "leaflet";

const props = defineProps({
  config: { type: Object, default: () => ({}) },
  modelValue: { type: Object, default: null },
  restrictRadius: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue", "device-location"]);
const el = ref(null);
let map = null;
let shopMarker = null;
let customerMarker = null;
let serviceCircle = null;
let connection = null;

const demoCenter = [10.7769, 106.7009]; // Diem nhin ban do mac dinh, KHONG la toa do cua quan.
const shop = computed(() =>
  props.config?.configured ? props.config.shop : null,
);
const radiusKm = computed(() => Number(props.config?.radius_km || 0));
function haversine(a, b) {
  const r = (n) => (n * Math.PI) / 180;
  const q =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) *
      Math.cos(r(b.lat)) *
      Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q));
}
const distanceKm = computed(() =>
  shop.value && props.modelValue
    ? haversine(shop.value, props.modelValue)
    : null,
);
const inside = computed(() =>
  distanceKm.value !== null ? distanceKm.value <= radiusKm.value : null,
);
const displayDistance = computed(() =>
  distanceKm.value === null
    ? "Chưa xác định"
    : `${distanceKm.value.toFixed(2)} km`,
);

function markerAt(point, kind) {
  const isShop = kind === "shop";
  return L.circleMarker([point.lat, point.lng], {
    radius: isShop ? 9 : 9,
    color: isShop ? "#1d1d1b" : "#faf9f6",
    fillColor: isShop ? "#1d1d1b" : "#8b6f4e",
    weight: 3,
    fillOpacity: 1,
  })
    .addTo(map)
    .bindPopup(
      isShop ? "Vị trí quán (đã cấu hình)" : "Vị trí giao do khách chọn",
    );
}

function draw() {
  if (!map) return;
  for (const layer of [shopMarker, customerMarker, serviceCircle, connection]) {
    if (layer) map.removeLayer(layer);
  }
  shopMarker = customerMarker = serviceCircle = connection = null;
  if (shop.value) {
    shopMarker = markerAt(shop.value, "shop");
    serviceCircle = L.circle([shop.value.lat, shop.value.lng], {
      radius: radiusKm.value * 1000,
      color: "#856c51",
      weight: 2,
      fillColor: "#c6ac86",
      fillOpacity: 0.15,
      dashArray: "6 5",
    })
      .addTo(map)
      .bindPopup(
        "Vùng giao dự kiến do quán cấu hình theo bán kính. Không phải ranh giới hành chính.",
      );
  }
  const p = props.modelValue;
  if (p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))) {
    customerMarker = markerAt(p, "customer");
    if (shop.value) {
      connection = L.polyline(
        [
          [shop.value.lat, shop.value.lng],
          [p.lat, p.lng],
        ],
        {
          color: "#8b6f4e",
          weight: 2,
          dashArray: "5 7",
        },
      ).addTo(map);
      if (props.restrictRadius)
        map.fitBounds(
          L.latLngBounds([
            [shop.value.lat, shop.value.lng],
            [p.lat, p.lng],
          ]).pad(0.35),
          { maxZoom: 14 },
        );
      else map.setView([p.lat, p.lng], 14);
    } else map.setView([p.lat, p.lng], 14);
  } else if (shop.value) {
    map.setView([shop.value.lat, shop.value.lng], 12);
  }
}

function onMapClick(e) {
  if (props.disabled) return;
  emit("update:modelValue", {
    lat: Number(e.latlng.lat.toFixed(7)),
    lng: Number(e.latlng.lng.toFixed(7)),
  });
}

const locating = ref(false);
function useDeviceLocation() {
  if (props.disabled || locating.value) return;
  if (
    !window.confirm(
      `Dùng vị trí thiết bị để tra địa chỉ giao hàng qua dịch vụ định vị được quán cấu hình (${props.config?.geocoder_provider || "chưa cấu hình"})? Bạn có thể nhập thủ công nếu không muốn chia sẻ.`,
    )
  )
    return;
  if (!navigator.geolocation) {
    window.alert(
      "Trình duyệt không hỗ trợ xác định vị trí. Hãy chọn điểm trên bản đồ.",
    );
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locating.value = false;
      if (map && !props.disabled)
        emit("device-location", {
          lat: Number(pos.coords.latitude.toFixed(7)),
          lng: Number(pos.coords.longitude.toFixed(7)),
        });
    },
    () => {
      locating.value = false;
      window.alert(
        "Không lấy được vị trí thiết bị. Bạn có thể chạm vào bản đồ để chọn thủ công.",
      );
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
  );
}

onMounted(async () => {
  await nextTick();
  map = L.map(el.value, { scrollWheelZoom: false }).setView(
    shop.value ? [shop.value.lat, shop.value.lng] : demoCenter,
    12,
  );
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
  }).addTo(map);
  map.on("click", onMapClick);
  draw();
  setTimeout(() => map?.invalidateSize(), 60);
});
onBeforeUnmount(() => {
  if (map) {
    map.off("click", onMapClick);
    map.remove();
    map = null;
  }
});
watch(
  () => [
    props.modelValue?.lat,
    props.modelValue?.lng,
    props.config?.configured,
    props.config?.radius_km,
  ],
  draw,
);
defineExpose({ useDeviceLocation });
</script>

<template>
  <section class="cs-delivery-map">
    <div class="cs-delivery-map-title">
      <div>
        <strong>Vị trí nhận hàng trên bản đồ</strong>
        <small>Nhấn vào bản đồ để đặt ghim chính xác tại nơi nhận.</small>
      </div>
      <button
        class="btn btn-light cs-map-location"
        type="button"
        :disabled="disabled || locating"
        @click="useDeviceLocation"
      >
        {{ locating ? "Đang định vị..." : "Vị trí của tôi" }}
      </button>
    </div>
    <div
      ref="el"
      class="cs-map-canvas"
      aria-label="Bản đồ chọn vị trí giao hàng"
    ></div>
    <div class="cs-map-stats">
      <span v-if="!config?.configured" class="cs-map-warning"
        >Quán chưa khai báo tọa độ; cần cấu hình SHOP_LAT, SHOP_LNG và bán
        kính.</span
      >
      <template v-else>
        <span
          >Khoảng cách đường thẳng: <strong>{{ displayDistance }}</strong></span
        >
        <span v-if="inside === true" class="cs-map-ok"
          >Trong vùng bán kính dự kiến</span
        >
        <span
          v-else-if="inside === false && restrictRadius"
          class="cs-map-warning"
          >Ngoài bán kính phục vụ đồ uống</span
        >
        <span v-else-if="inside === false"
          >Ngoài vùng giao đồ uống; cà phê đóng gói vẫn có thể giao theo vùng
          được cấu hình</span
        >
        <span v-else>Chưa chọn điểm giao</span>
      </template>
    </div>
    <p class="cs-map-disclaimer">
      Vùng màu nâu là phạm vi giao hàng do quán cấu hình,
      <strong>không phải ranh giới nội thành chính thức</strong>. Khoảng cách là
      đường chim bay, không phải quãng đường lái xe. Phí giao hàng cuối cùng do
      Backend xác nhận.
    </p>
  </section>
</template>
