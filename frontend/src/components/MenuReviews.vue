<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useAuthStore } from "../stores/auth";
import { useRoute } from "vue-router";
import { Star, ArrowLeft, ArrowRight, CheckCircle } from "lucide-vue-next";
import { getReviews, getEligibleReviews, createReview } from "../api/review";
import { errorText } from "../api/axios";

const auth = useAuthStore(),
  route = useRoute();
const reviews = ref([]),
  page = ref(1),
  total = ref(0),
  average = ref(0),
  loading = ref(false),
  error = ref("");
const eligible = ref([]),
  eligiblePage = ref(1),
  eligibleTotal = ref(0),
  eligibleLoading = ref(false),
  eligibleError = ref("");
const selected = ref(""),
  rating = ref(5),
  comment = ref(""),
  saving = ref(false),
  formError = ref(""),
  success = ref("");
const isCustomer = computed(() => auth.loggedIn && auth.role === "CUSTOMER");
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / 6)));
const eligiblePageCount = computed(() =>
  Math.max(1, Math.ceil(eligibleTotal.value / 20)),
);
let reviewRequest = 0,
  eligibleRequest = 0;
async function loadReviews(p = 1) {
  const id = ++reviewRequest;
  loading.value = true;
  error.value = "";
  try {
    const data = await getReviews({ page: p, limit: 6 });
    if (id !== reviewRequest) return;
    reviews.value = data.items || [];
    total.value = Number(data.tong) || 0;
    average.value = Number(data.diem_trung_binh) || 0;
    page.value = p;
  } catch (e) {
    if (id === reviewRequest) error.value = errorText(e);
  } finally {
    if (id === reviewRequest) loading.value = false;
  }
}
async function loadEligible(p = 1) {
  const id = ++eligibleRequest;
  eligible.value = [];
  selected.value = "";
  eligibleError.value = "";
  eligibleTotal.value = 0;
  if (!isCustomer.value) {
    eligibleLoading.value = false;
    return;
  }
  eligibleLoading.value = true;
  try {
    const data = await getEligibleReviews({ page: p, limit: 20 });
    if (id !== eligibleRequest) return;
    eligible.value = data.items || [];
    eligibleTotal.value = Number(data.tong) || 0;
    eligiblePage.value = p;
    if (eligible.value.length)
      selected.value = String(eligible.value[0].ma_chi_tiet_don);
  } catch (e) {
    if (id === eligibleRequest) eligibleError.value = errorText(e);
  } finally {
    if (id === eligibleRequest) eligibleLoading.value = false;
  }
}
async function submit() {
  if (saving.value || !isCustomer.value) return;
  formError.value = "";
  success.value = "";
  const id = Number(selected.value),
    text = comment.value.trim();
  if (
    !eligible.value.some((item) => Number(item.ma_chi_tiet_don) === id) ||
    !text ||
    text.length > 1000
  ) {
    formError.value = "Vui lòng chọn sản phẩm đã mua và nhập nhận xét.";
    return;
  }
  saving.value = true;
  const owner = auth.user?.ma_nguoi_dung;
  try {
    await createReview({
      ma_chi_tiet_don: id,
      so_sao: rating.value,
      noi_dung: text,
    });
    if (auth.user?.ma_nguoi_dung === owner) {
      success.value = "Cảm ơn bạn! Đánh giá đã được đăng.";
      comment.value = "";
      rating.value = 5;
      await loadEligible();
    }
    await loadReviews();
  } catch (e) {
    if (auth.user?.ma_nguoi_dung === owner) formError.value = errorText(e);
  } finally {
    saving.value = false;
  }
}
function dateLabel(date) {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN");
}
onMounted(() => loadReviews());
watch(
  () => [isCustomer.value, auth.user?.ma_nguoi_dung],
  () => {
    comment.value = "";
    rating.value = 5;
    success.value = "";
    formError.value = "";
    loadEligible();
  },
  { immediate: true },
);
</script>
<template>
  <section id="reviews" class="cs-reviews" aria-labelledby="reviews-heading">
    <div class="cs-reviews-heading">
      <div>
        <span class="eyebrow">YOUR COFFEE MOMENTS</span>
        <h2 id="reviews-heading">Khách hàng nói gì?</h2>
        <p>
          Những chia sẻ từ khách hàng đã trải nghiệm sản phẩm của coffeShop.
        </p>
      </div>
      <div v-if="total && !error" class="cs-review-summary">
        <strong>{{ average.toFixed(1) }}<small> / 5</small></strong>
        <div>
          <div class="cs-review-stars" aria-hidden="true">
            <Star
              v-for="n in 5"
              :key="n"
              :size="16"
              :class="{ filled: n <= Math.round(average) }"
            />
          </div>
          <span>{{ total }} đánh giá đã xác minh</span>
        </div>
      </div>
    </div>
    <div v-if="loading" class="busy">Đang tải đánh giá...</div>
    <div v-else-if="error" class="notice notice-error">
      {{ error }}
      <button class="cs-text-action" type="button" @click="loadReviews(page)">
        Thử lại
      </button>
    </div>
    <div v-else-if="!reviews.length" class="cs-review-empty">
      Chưa có đánh giá. Hãy chia sẻ trải nghiệm sau khi nhận sản phẩm nhé.
    </div>
    <div v-else class="cs-review-grid">
      <article
        v-for="item in reviews"
        :key="item.ma_danh_gia"
        class="cs-review-card"
      >
        <div class="cs-review-card-top">
          <div
            class="cs-review-stars"
            :aria-label="`${item.so_sao} trên 5 sao`"
          >
            <Star
              v-for="n in 5"
              :key="n"
              :size="16"
              :class="{ filled: n <= Number(item.so_sao) }"
              aria-hidden="true"
            />
          </div>
          <time>{{ dateLabel(item.ngay_danh_gia) }}</time>
        </div>
        <RouterLink
          :to="`/products/${item.ma_san_pham}`"
          class="cs-reviewed-product"
          >{{ item.ten_san_pham }}</RouterLink
        >
        <span class="cs-reviewed-variant">{{ item.ten_bien_the }}</span>
        <p class="cs-review-content">
          {{ item.noi_dung || "Khách hàng đã gửi đánh giá sao." }}
        </p>
        <div class="cs-review-author">
          <span class="cs-review-avatar">{{
            (item.ten_hien_thi || "K").charAt(0).toUpperCase()
          }}</span>
          <div>
            <strong>{{ item.ten_hien_thi || "Khách hàng" }}</strong
            ><span><CheckCircle :size="12" /> Đã mua hàng</span>
          </div>
        </div>
      </article>
    </div>
    <div v-if="pageCount > 1 && !error" class="cs-review-pagination">
      <button
        type="button"
        class="cs-slide-button"
        :disabled="loading || page <= 1"
        aria-label="Trang đánh giá trước"
        @click="loadReviews(page - 1)"
      >
        <ArrowLeft :size="18" /></button
      ><span>{{ page }} / {{ pageCount }}</span
      ><button
        type="button"
        class="cs-slide-button"
        :disabled="loading || page >= pageCount"
        aria-label="Trang đánh giá tiếp theo"
        @click="loadReviews(page + 1)"
      >
        <ArrowRight :size="18" />
      </button>
    </div>
    <div class="cs-review-write">
      <div>
        <span class="eyebrow">SHARE YOUR EXPERIENCE</span>
        <h3>Gửi đánh giá của bạn.</h3>
        <p>
          Chỉ khách hàng đã hoàn thành đơn và thanh toán thành công mới có thể
          đánh giá sản phẩm trong đơn đó.
        </p>
      </div>
      <div v-if="!auth.loggedIn">
        <RouterLink
          class="btn btn-dark"
          :to="{ name: 'login', query: { redirect: route.fullPath } }"
          >Đăng nhập để đánh giá <ArrowRight :size="16"
        /></RouterLink>
      </div>
      <div v-else-if="!isCustomer" class="cs-review-empty">
        Vui lòng sử dụng tài khoản khách hàng để gửi đánh giá.
      </div>
      <div v-else>
        <p v-if="success" class="cs-review-success" role="status">
          {{ success }}
        </p>
        <p v-if="formError" class="notice notice-error" role="alert">
          {{ formError }}
        </p>
        <p v-if="eligibleLoading" class="busy">Đang kiểm tra đơn đã mua...</p>
        <div v-else-if="eligibleError" class="notice notice-error">
          {{ eligibleError }}
          <button type="button" class="cs-text-action" @click="loadEligible()">
            Thử lại
          </button>
        </div>
        <div v-else-if="!eligible.length" class="cs-review-empty">
          Bạn chưa có sản phẩm đủ điều kiện đánh giá hoặc đã đánh giá tất cả sản
          phẩm đã mua.
          <RouterLink to="/my-orders" class="cs-text-action"
            >Xem đơn hàng</RouterLink
          >
        </div>
        <form v-else class="cs-review-form" @submit.prevent="submit">
          <label for="review-product">Sản phẩm đã mua</label>
          <select
            id="review-product"
            class="select"
            v-model="selected"
            :disabled="saving"
            required
          >
            <option
              v-for="item in eligible"
              :key="item.ma_chi_tiet_don"
              :value="String(item.ma_chi_tiet_don)"
            >
              {{ item.ten_san_pham }} · {{ item.ten_bien_the }} ·
              {{ item.ma_don }}
            </option>
          </select>
          <div v-if="eligiblePageCount > 1" class="cs-review-pagination">
            <button
              type="button"
              class="cs-slide-button"
              :disabled="saving || eligiblePage <= 1"
              aria-label="Đơn mua trước"
              @click="loadEligible(eligiblePage - 1)"
            >
              <ArrowLeft :size="15" /></button
            ><span>{{ eligiblePage }} / {{ eligiblePageCount }}</span
            ><button
              type="button"
              class="cs-slide-button"
              :disabled="saving || eligiblePage >= eligiblePageCount"
              aria-label="Đơn mua tiếp"
              @click="loadEligible(eligiblePage + 1)"
            >
              <ArrowRight :size="15" />
            </button>
          </div>
          <fieldset class="cs-review-rating">
            <legend>Chất lượng sản phẩm</legend>
            <div>
              <button
                v-for="n in 5"
                :key="n"
                type="button"
                :disabled="saving"
                :aria-label="`${n} sao`"
                :aria-pressed="rating === n"
                @click="rating = n"
              >
                <Star :size="26" :class="{ filled: n <= rating }" /></button
              ><span>{{ rating }}/5</span>
            </div>
          </fieldset>
          <label for="review-comment">Nhận xét của bạn</label
          ><textarea
            id="review-comment"
            class="input"
            v-model="comment"
            :disabled="saving"
            rows="4"
            maxlength="1000"
            required
            placeholder="Bạn cảm nhận thế nào về hương vị, chất lượng sản phẩm?"
          ></textarea>
          <div class="cs-review-form-bottom">
            <small>{{ comment.length }}/1000 ký tự</small
            ><button
              class="btn btn-dark"
              type="submit"
              :disabled="saving || !selected || !comment.trim()"
            >
              {{ saving ? "Đang gửi..." : "Gửi đánh giá" }}
              <ArrowRight :size="16" />
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>
