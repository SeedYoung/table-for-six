<template>
  <view>
    <view class="identity" @touchstart="start = $event.touches[0].clientY" @touchend="pull">
      <view class="press" @tap="emit('show','个人主页')">
        <view class="avatar center">{{ state.nickname.slice(0, 1) }}</view>
        <view class="nickname">{{ state.nickname }}</view>
        <view class="tag">{{ state.bio || '#新用户' }}</view>
      </view>
      <button class="verify center" :class="{ done: state.verified }" @tap="emit('show','实名认证')">{{ state.verified ? '已实名认证' : '未实名认证' }}<view class="arrow" /></button>
      <button class="pull center" @tap="emit('show','个人主页')"><view class="arrow" />下拉进入个人主页</button>
      <view class="handle"></view>
    </view>
    <view class="tools between">
      <button v-for="item in tools" :key="item.icon" class="tool center" @tap="emit('show',item.title)">
        <image :src="'/static/' + item.icon + '.png'" />{{ item.title }}
      </button>
    </view>
    <view class="list">
      <button v-for="item in menu" :key="item.icon" class="menu row" @tap="emit('show',item.title)">
        <image :src="'/static/' + item.icon + '.png'" />{{ item.title }}<view class="arrow" />
      </button>
    </view>
  </view>
</template>
<script setup>
import { state } from '../../lib/store'
const emit = defineEmits(['show'])
let start = 0
function pull(e) {
  if (e.changedTouches[0].clientY - start > 52) emit('show', '个人主页')
}
const tools = [
  { title: '我的活动', icon: 'time' }, { title: '我的同桌', icon: 'friend' },
  { title: '礼券卡包', icon: 'ticket' }, { title: '我的订单', icon: 'orders' }
]
const menu = [
  { title: '帮助与服务', icon: 'help' }, { title: '加入社群', icon: 'community' }, { title: '设置', icon: 'settings' }
]
</script>
<style scoped>
.identity { padding-top: 49rpx; padding-bottom: 27rpx; position: relative; text-align: center; }
.identity::before { content: ""; position: absolute; inset: -300rpx 0 0; border-radius: 0 0 50% 50% / 0 0 75rpx 75rpx; box-shadow: 0 16rpx 34rpx #50392008; pointer-events: none; }
.avatar { width: 191rpx; height: 191rpx; margin: auto; border-radius: 50%; background: linear-gradient(135deg,#f2e4d0,#e6d2b8); border: 8rpx solid white; font-weight: bold; color: #6a5745; font-size: 52rpx; box-shadow: 0 10rpx 40rpx #45301e1c; }
.nickname { margin-top: 27rpx; font-weight: 700; font-size: 36rpx; letter-spacing: 1rpx; }
.tag { font-size: 24rpx; margin-top: 11rpx; color: #68635e; }
.verify { height: 46rpx; background: #6f6962; color: white; font-weight: 600; font-size: 22rpx; width: 168rpx; margin: 14rpx auto 0; border-radius: 25rpx; }
.verify .arrow { width: 8rpx; height: 8rpx; margin-left: 5rpx; }
.verify.done { background: var(--brand); }
.pull { margin: 49rpx auto 0; color: #78736d; letter-spacing: 1rpx; font-size: 22rpx; }
.pull .arrow { transform: rotate(45deg); margin: -5rpx 15rpx 0 0; color: #8d7f6d; }
.handle { width: 64rpx; height: 8rpx; margin: 12rpx auto 0; background: #c2bcb5; border-radius: 6rpx; }
.tools { margin: 42rpx 37rpx 21rpx; }
.tool { background: white; flex-direction: column; gap: 18rpx; padding-top: 13rpx; height: 140rpx; width: 153rpx; border-radius: 4rpx; box-shadow: 0 14rpx 50rpx #4732110f; transform: rotate(-1deg); font-size: 20rpx; }
.tool:nth-child(3) { transform: rotate(2deg); }
.tool image { width: 54rpx; height: 54rpx; }
.list { background: white; border-radius: 44rpx; margin: 0 36rpx; padding: 0 37rpx; }
.menu { width: 100%; height: 124rpx; font-size: 27rpx; padding: 0 5rpx; border-bottom: 1rpx solid #f2eee9; }
.menu:last-child { border-bottom: 0; }
.menu image { width: 43rpx; height: 42rpx; margin-right: 19rpx; }
.menu .arrow { margin-left: auto; color: #aaa; }
</style>
