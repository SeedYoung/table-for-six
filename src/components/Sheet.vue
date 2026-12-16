<template>
  <view class="fixed veil" @tap.self="$emit('close')" @touchmove.stop>
    <view class="drawer">
      <view class="between heading">
        <text>{{ title }}</text>
        <button class="close center" aria-label="关闭" @tap="$emit('close')">×</button>
      </view>
      <scroll-view scroll-y class="body"><slot /></scroll-view>
    </view>
  </view>
</template>
<script setup>
defineProps({ title: String })
defineEmits(['close'])
</script>
<style scoped>
.veil { top: 0; bottom: 0; background: #24160d55; z-index: 50; display: flex; align-items: flex-end; }
.drawer { width: 100%; background: #fffdf9; border-radius: 50rpx 50rpx 0 0; padding: 36rpx 40rpx calc(32rpx + var(--safe)); animation: rise .2s ease-out; }
.heading { font-size: 34rpx; font-weight: 700; margin-bottom: 26rpx; }
.close { width: 59rpx; height: 59rpx; font-size: 38rpx; border-radius: 50%; font-weight: 400; background: #f5eee6; color: #7f7269; }
.body { max-height: 66vh; }
@keyframes rise { from { transform: translateY(30%); opacity: .3; } }
</style>
