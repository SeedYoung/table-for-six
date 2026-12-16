<template>
  <view class="top" :style="layout">
    <!-- #ifdef H5 -->
    <view class="status between">
      <text>{{ clock }}</text><image src="/static/status.png" class="signal" />
    </view>
    <view class="capsule row">
      <button class="center" aria-label="更多" @tap="more"><view class="dot"></view></button>
      <button class="center" aria-label="返回发现" @tap="$emit('home')"><view class="ring center"><view /></view></button>
    </view>

    <!-- #endif -->
    <slot />
  </view>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
const emit = defineEmits(['home', 'help'])
let layout = {}
// #ifdef MP-WEIXIN
const rect = uni.getMenuButtonBoundingClientRect()
if (rect && rect.height) {
  const right = uni.getWindowInfo().windowWidth - rect.left
  layout = { paddingTop: rect.top + 'px', height: rect.bottom + 'px', paddingRight: (right + 8) + 'px' }
}
// #endif
// #ifdef H5
const clock = ref('')
function time() {
  const date = new Date()
  clock.value = date.getHours() + ':' + String(date.getMinutes()).padStart(2, '0')
}
time()
const timer = setInterval(time, 15000)
onUnmounted(() => clearInterval(timer))
function more() {
  uni.showActionSheet({ itemList: ['返回发现', '帮助与服务'], success: ({tapIndex}) => emit(tapIndex ? 'help' : 'home') })
}
// #endif
</script>

<style scoped>
.top { position: relative; display: flex; align-items: center; padding: 102rpx 194rpx 0 0; height: 164rpx; }
.status { position: absolute; left: 80rpx; right: 50rpx; top: 25rpx; height: 50rpx; font: 600 34rpx/1 Arial, sans-serif; color: black; }
.signal { width: 154rpx; height: 30rpx; }
.capsule { position: absolute; top: 102rpx; right: 13rpx; width: 166rpx; height: 62rpx; border-radius: 60rpx; border: 1rpx solid #0001; background: #ffffff99; }
.capsule button { width: 50%; height: 100%; }
.capsule::after { content: ""; width: 1rpx; height: 38rpx; position: absolute; left: 50%; background: #0002; }
.dot { width: 13rpx; height: 13rpx; border-radius: 50%; background: #191919; box-shadow: -14rpx 0 0 -2rpx #191919,14rpx 0 0 -2rpx #191919; }
.ring { border-radius: 100%; width: 33rpx; height: 33rpx; border: 4rpx solid #191919; }
.ring view { border-radius: 100%; width: 12rpx; height: 12rpx; background: #191919; }

</style>
