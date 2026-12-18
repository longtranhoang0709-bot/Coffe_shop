<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { listAvailablePromotions } from '../api/promotions'
import { formatVND } from '../format'
import { errorText } from '../api/axios'
const props=defineProps({modelValue:{type:String,default:''},subtotal:{type:Number,default:0},disabled:Boolean})
const emit=defineEmits(['update:modelValue'])
const rows=ref([]),loading=ref(false),error=ref(''),ready=ref(false)
const eligible=r=>Number(props.subtotal)>=Number(r.don_toi_thieu||0)
const selected=computed(()=>rows.value.find(r=>r.ma_code===props.modelValue))
function label(r){
  const benefit=r.loai_giam==='PHAN_TRAM'?`Giảm ${Number(r.gia_tri_giam)}%`:`Giảm ${formatVND(r.gia_tri_giam)}`
  return `${r.ma_code} · ${benefit}${r.giam_toi_da!=null?' (tối đa '+formatVND(r.giam_toi_da)+')':''} · Đơn từ ${formatVND(r.don_toi_thieu)}${eligible(r)?'':' · Chưa đủ điều kiện'}`
}
async function load(){
  if(loading.value)return
  loading.value=true;error.value=''
  try{const result=await listAvailablePromotions();if(!Array.isArray(result))throw new Error('Danh sách mã không hợp lệ');rows.value=result;ready.value=true}
  catch(e){error.value=errorText(e,'Không tải được mã ưu đãi.');ready.value=false}
  finally{loading.value=false}
}
watch([rows,()=>props.subtotal],()=>{if(ready.value&&props.modelValue&&(!selected.value||!eligible(selected.value)))emit('update:modelValue','')})
onMounted(load)
</script>
<template>
  <div class="field checkout-coupon">
    <label for="coupon">Mã ưu đãi</label>
    <select id="coupon" class="select" :value="modelValue" :disabled="disabled||loading||!ready" @change="emit('update:modelValue',$event.target.value)">
      <option value="">{{loading?'Đang tải mã...':'Không sử dụng / Chọn mã giảm giá'}}</option>
      <option v-for="r in rows" :key="r.ma_code" :value="r.ma_code" :disabled="!eligible(r)">{{label(r)}}</option>
    </select>
    <p v-if="selected" class="checkout-help">{{label(selected)}}. Mức giảm chính thức do Backend xác nhận.</p>
    <p v-else-if="ready&&!rows.length" class="checkout-help">Hiện chưa có mã ưu đãi còn hiệu lực.</p>
    <p v-if="error" class="checkout-help checkout-warn" role="alert">{{error}}</p>
    <button type="button" class="inline-link" :disabled="disabled||loading" @click="load">Làm mới mã ưu đãi</button>
    <button v-if="modelValue" type="button" class="inline-link" :disabled="disabled" @click="emit('update:modelValue','')">Bỏ mã</button>
  </div>
</template>
