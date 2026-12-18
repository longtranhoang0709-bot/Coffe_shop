<script setup>
import { computed, onMounted, ref } from "vue";
import { loadCatalog, matchProvince, matchWard } from "../address/catalog";
const props = defineProps({
  city: { type: String, default: "" },
  ward: { type: String, default: "" },
  disabled: Boolean,
  idPrefix: { type: String, default: "address" },
});
const emit = defineEmits(["update:city", "update:ward"]);
const data = ref([]),
  loading = ref(true),
  failure = ref(false);
async function load() {
  loading.value = true;
  failure.value = false;
  try {
    data.value = await loadCatalog();
  } catch {
    failure.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
const province = computed(() => matchProvince(data.value, props.city));
const currentWard = computed(() => matchWard(province.value, props.ward));
function changeCity(e) {
  const p = data.value.find((x) => x.code === e.target.value);
  emit("update:city", p?.name || "");
  emit("update:ward", "");
}
function changeWard(e) {
  const w = province.value?.wards.find((x) => x.code === e.target.value);
  emit("update:ward", w?.name || "");
}
</script>
<template>
  <div class="field">
    <label :for="idPrefix + '-province'">Tỉnh / thành phố</label>
    <input
      v-if="failure"
      :id="idPrefix + '-province'"
      :value="city"
      @input="emit('update:city', $event.target.value)"
      class="input"
      maxlength="100"
      :disabled="disabled"
      required
    />
    <select
      v-else
      :id="idPrefix + '-province'"
      class="select"
      :value="province?.code || (city ? 'legacy' : '')"
      :disabled="disabled || loading"
      @change="changeCity"
      required
    >
      <option value="">
        {{ loading ? "Đang tải danh mục..." : "Chọn tỉnh / thành phố" }}
      </option>
      <option v-if="city && !province" value="legacy" disabled>
        {{ city }} (địa chỉ cũ)
      </option>
      <option v-for="p in data" :key="p.code" :value="p.code">
        {{ p.name }}
      </option>
    </select>
    <small v-if="failure"
      >Chưa tải được danh mục. Có thể nhập thủ công.
      <button type="button" class="text-button" @click="load">
        Thử lại
      </button></small
    >
  </div>
  <div class="field">
    <label :for="idPrefix + '-ward'">Phường / xã / đặc khu</label>
    <input
      v-if="failure"
      :id="idPrefix + '-ward'"
      :value="ward"
      @input="emit('update:ward', $event.target.value)"
      class="input"
      maxlength="100"
      :disabled="disabled"
      required
    />
    <select
      v-else
      :id="idPrefix + '-ward'"
      class="select"
      :value="currentWard?.code || (ward ? 'legacy' : '')"
      :disabled="disabled || loading || !province"
      @change="changeWard"
      required
    >
      <option value="">
        {{
          province
            ? "Chọn phường / xã / đặc khu"
            : "Chọn tỉnh / thành phố trước"
        }}
      </option>
      <option v-if="ward && !currentWard" value="legacy" disabled>
        {{ ward }} (cần kiểm tra địa chỉ cũ)
      </option>
      <option v-for="w in province?.wards || []" :key="w.code" :value="w.code">
        {{ w.name }}
      </option>
    </select>
  </div>
</template>
