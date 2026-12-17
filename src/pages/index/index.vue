<template>
  <view class="screen main" :class="'tab-' + nav.tab">
    <TopBar @home="switchTab(0)" @help="show('帮助与服务')">
      <view v-if="nav.tab === 0" class="heading between">
        <image class="logo" src="/static/wordmark.png" />
        <button class="city center" @tap="show('选择城市')">{{ state.city }}<view class="triangle" /></button>
      </view>
      <view v-else-if="nav.tab === 1" class="meet-title">發現</view>
      <view v-else-if="nav.tab === 2" class="msg-title">消息</view>
      <button v-else class="user-id row" @tap="copy('143606')">ID 143606<image src="/static/copy.png" /></button>
    </TopBar>

    <Discover v-if="nav.tab === 0" @show="show" />
    <view v-else-if="nav.tab === 1">
      <view v-if="!active.length" class="guide">
        <view class="stack">
          <view v-for="i in 3" :key="i" class="stub row">
            <view class="square"></view><view class="lines"><view /><view /></view>
          </view>
        </view>
        <view class="intro">第一次来 Table For Six?</view>
        <view class="subtitle">2 分钟，模拟 T46 的一晚</view>
        <button class="primary" @tap="show('新手指引')">看看新手指引</button>
      </view>
      <view v-else class="records">
        <view v-for="order in active" :key="order.id" class="panel press row" @tap="viewOrder(order)">
          <image class="thumb" :src="'/static/'+order.eventId+'.png'" mode="aspectFill" />
          <view><view class="record-title">{{ order.name }}</view><view>{{ order.time }}</view>
            <view class="accent">{{ order.guests }} 人 · 已预约</view></view>
          <view class="arrow" />
        </view>
      </view>
    </view>
    <view v-else-if="nav.tab === 2">
      <view v-if="!state.messages.length" class="empty">
        <view class="alert center"><view /><view /></view>暂无消息
      </view>
      <view v-else class="records">
        <view v-for="(msg,i) in state.messages" :key="i" class="panel press" @tap="read(msg)">
          <view class="record-title row">{{ msg.title }}<view v-if="!msg.read" class="unread" /></view>
          <view class="muted">{{ msg.text }}</view>
        </view>
      </view>
    </view>
    <Profile v-else @show="show" />

    <!-- #ifdef H5 -->
    <view class="fixed home-indicator"></view>
    <!-- #endif -->
    <view class="fixed nav row">
      <button v-for="(tab,i) in tabs" :key="tab.icon" :class="['nav-item','center',{selected:nav.tab === i}]" @tap="switchTab(i)">
        <image :src="'/static/'+tab.icon+(nav.tab === i ? '-active' : '')+'.png'" mode="aspectFit" />
        <text>{{ tab.name }}</text><view v-if="i === 2 && unread" class="unread badge" />
      </button>
    </view>
    <Actions v-if="sheet" :key="sheet" :title="sheet" :order="orderToShow" @show="show" @browse="switchTab(0)" />
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import TopBar from '../../components/TopBar.vue'
import Discover from './Discover.vue'
import Profile from './Profile.vue'
import Actions from './Actions.vue'
import { state, nav, toast, copy, refresh, readMessage } from '../../lib/store'
import { onShow } from '@dcloudio/uni-app'

const tabs = [
  { name: '首页', icon: 'symbol' }, { name: '發現', icon: 'calendar' },
  { name: '消息', icon: 'chat' }, { name: '我的', icon: 'user' }
]
const sheet = ref('')
const orderToShow = ref(null)
const active = computed(() => state.orders.filter(o => !o.cancelled))
const unread = computed(() => state.messages.some(m => !m.read))
function show(title, order) {
  orderToShow.value = order
  sheet.value = title
}
function switchTab(index) {
  show('')
  nav.tab = index
  uni.pageScrollTo({ scrollTop: 0, duration: 0 })
}
onShow(() => { refresh(); if (nav.tab === 1) switchTab(1) })
function viewOrder(order) { show('预约详情',order) }
async function read(msg) {
  const result = await readMessage(msg)
  const order = state.orders.find(o => o.id === (result?.orderId || msg.orderId))
  if (order) viewOrder(order)
  else toast('该订单已不存在')
}
</script>

<style scoped>
.main { padding-bottom: calc(154rpx + var(--safe)); background: var(--paper); }
.tab-0 { background: #faf4ea; }
.tab-3 { background: radial-gradient(ellipse 70% 420rpx at 20% 140rpx,#fae7cc,transparent),radial-gradient(ellipse 67% 420rpx at 85% 150rpx,#ecebe0,transparent),#fcf7ef; }
.heading { flex: 1; margin-left: 37rpx; }
.logo { width: 255rpx; height: 65rpx; }
.city { background: white; height: 60rpx; width: 121rpx; border-radius: 36rpx; font-size: 23rpx; }
.triangle { width: 0; height: 0; border: 8rpx solid transparent; border-bottom: 0; border-top-color: #262422; margin: 3rpx 0 0 14rpx; }
.meet-title { color: #000; margin: 11rpx 0 0 56rpx; font-size: 34rpx; font-weight: bold; }
.msg-title { position: absolute; left: 50%; transform: translateX(-50%); font-weight: bold; font-size: 29rpx; letter-spacing: 2rpx; }
.user-id { margin-left: 46rpx; color: #887e72; font-size: 23rpx; letter-spacing: .5rpx; }
.user-id image { width: 20rpx; height: 20rpx; margin-left: 10rpx; }
.guide { margin-top: 311rpx; margin-top: clamp(92rpx,calc(50vh - 501rpx),311rpx); text-align: center; }
.stack { height: 310rpx; }
.stub { position: relative; width: 596rpx; height: 119rpx; border-radius: 32rpx; background: white; margin: 0 auto -23rpx; z-index: 3; }
.stub:nth-child(2) { opacity: .56; transform: scaleX(.9); z-index: 2; }
.stub:nth-child(3) { opacity: .32; transform: scaleX(.825); z-index: 1; }
.square { width: 73rpx; height: 73rpx; border-radius: 17rpx; background: #f0ece7; margin: 0 36rpx 0 29rpx; }
.lines view { width: 260rpx; height: 17rpx; border-radius: 8rpx; background: #ebe7e1; }
.lines view+view { margin-top: 14rpx; width: 175rpx; }
.intro { font-size: 35rpx; letter-spacing: .45rpx; font-weight: 700; margin-top: 103rpx; color: #17120f; }
.subtitle { color: #9a938a; font-size: 24rpx; margin-top: 22rpx; letter-spacing: 1rpx; }
.guide .primary { width: 327rpx; height: 96rpx; margin: 62rpx auto 0; font-size: 24rpx; }
.empty { margin-top: 229rpx; text-align: center; color: #999; font-size: 25rpx; letter-spacing: 1rpx; }
.alert { flex-direction: column; width: 128rpx; height: 128rpx; border: 13rpx solid #e5e1dc; border-radius: 50%; margin: auto auto 46rpx; gap: 13rpx; }
.alert view { width: 13rpx; height: 38rpx; background: #e5e1dc; }
.alert view+view { height: 13rpx; }
.nav { bottom: max(20rpx,var(--safe)); width: 674rpx; height: 115rpx; border-radius: 65rpx; background: #fffef5e8; backdrop-filter: blur(18px); border-top: 1rpx solid white; box-shadow: 0 9rpx 48rpx #342f221b; padding: 6rpx; }
.nav-item { position: relative; flex-direction: column; width: 25%; height: 100%; border-radius: 60rpx; padding-top: 3rpx; font-size: 16rpx; font-weight: 600; gap: 4rpx; line-height: 20rpx; }
.nav-item text { font-size: 16.5rpx; }
.nav-item image { width: 43rpx; height: 43rpx; mix-blend-mode: multiply; }
.nav-item:first-child image { height: 43rpx; width: 39rpx; margin-top: -2rpx; }
.selected { color: var(--brand); background: linear-gradient(#efe6dd44,#f8f0e9a6); box-shadow: inset 0 0 3rpx #f7f1ec,0 2rpx 8rpx #5d381308; }
.records { margin-top: 44rpx; }
.record-title { font-size: 30rpx; font-weight: bold; margin-bottom: 10rpx; }
.thumb { width: 105rpx; height: 130rpx; border-radius: 24rpx; margin-right: 24rpx; }
.records .arrow { margin-left: auto; }
.unread { width: 14rpx; height: 14rpx; border-radius: 50%; background: var(--action); margin-left: 10rpx; }
.badge { position: absolute; top: 14rpx; right: 47rpx; }
</style>
