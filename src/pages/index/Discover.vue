<template>
  <view class="discover">
    <swiper class="banner" circular :current="slide" @change="slide = $event.detail.current">
      <swiper-item v-for="(item, index) in posters" :key="item.title" @tap="choose(index)">
        <image v-if="index === 3" class="art" src="/static/match.png" aria-label="词不一样就跑步，来测测和朋友的默契！" />
        <view v-else class="promo between" :class="'slide-' + index">
          <view><view class="promo-title">{{ item.title }}</view><view>{{ item.text }}</view></view>
          <image :src="'/static/' + item.image + '.png'" mode="aspectFill" />
        </view>
      </swiper-item>
    </swiper>
    <view class="dots center">
      <button v-for="(_, i) in posters" :key="i" class="center" :aria-label="'海报' + (i+1)" @tap="slide = i">
        <view :class="{ lit: slide === i }"></view>
      </button>
    </view>
    <view v-for="event in events" :key="event.id" class="event row press" @tap="openEvent(event.id, event.slots[0].day)">
      <image class="cover" :src="'/static/' + event.id + '.png'" mode="aspectFill" />
      <view class="info">
        <view class="between name">{{ state.city }}{{ event.name }}<view class="arrow" /></view>
        <view class="where">{{ state.city }}市中心某{{ event.place }} · {{ event.time }}</view>
        <view class="row dates">
          <button v-for="slot in event.slots" :key="slot.day" class="date" @tap.stop="openEvent(event.id, slot.day)">
            <text class="day">{{ slot.hint || slot.week }}</text><text>12月{{ slot.day }}日</text>
          </button>
        </view>
      </view>
    </view>
    <button class="support center" aria-label="帮助与服务" @tap="emit('show','帮助与服务')"><image src="/static/contact.png" /></button>
    <view class="extra">
      <view class="extra-title center">更多玩法</view>
      <view class="between">
        <button class="extra-card" @tap="emit('show','新手指引')">初次见面<br/>新手指引</button>
        <button class="extra-card game" @tap="emit('show','默契挑战')">词不一样<br/>就跑步</button>
      </view>
    </view>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { events } from '../../lib/events.mjs'
import { state, openEvent } from '../../lib/store'
const emit = defineEmits(['show'])
const slide = ref(3)
const posters = [
  { title: '盲盒酒局', text: '举杯，认识新朋友', image: 'drink' },
  { title: '盲盒饭局', text: '六个人，一桌好菜', image: 'dinner' },
  { title: '第一次来？', text: '看看新手指引', image: 'drink' },
  { title: '默契挑战' }
]
function choose(i) {
  if (i < 2) openEvent(events[i].id, events[i].slots[0].day)
  else emit('show', i === 2 ? '新手指引' : '默契挑战')
}
</script>
<style scoped>
.discover { position: relative; margin: 34rpx 38rpx 0; }
.banner { width: 100%; height: 290rpx; border-radius: 48rpx; overflow: hidden; transform: translateZ(0); }
.art { width: 100%; height: 100%; }
.promo { height: 100%; background: #fae4d5; color: #983e18; padding-left: 46rpx; font-size: 26rpx; }
.slide-1 { background: #fcf1cd; color: #5b5824; }
.slide-2 { background: #f5d5bb; color: #603625; }
.promo-title { font-size: 52rpx; font-weight: 750; margin-bottom: 16rpx; }
.promo image { width: 45%; height: 100%; border-radius: 150rpx 0 0 150rpx; }
.dots { height: 62rpx; padding-bottom: 14rpx; }
.dots button { width: 29rpx; height: 44rpx; }
.dots view { background: #d3cec4; width: 10rpx; height: 10rpx; border-radius: 50%; }
.dots .lit { background: var(--brand); }
.event { height: 319rpx; border-radius: 46rpx; background: white; box-shadow: 0 1rpx 34rpx #472d0f0c; overflow: hidden; margin-bottom: 23rpx; }
.cover { width: 231rpx; height: 100%; flex: none; }
.info { padding: 59rpx 0 0 32rpx; height: 100%; flex: 1; }
.name { font-size: 29rpx; font-weight: 700; letter-spacing: .6rpx; margin-right: 61rpx; line-height: 42rpx; }
.name .arrow { width: 21rpx; height: 21rpx; border-width: 0 5rpx 5rpx 0; border-radius: 3rpx; }
.where { margin-top: 14rpx; line-height: 33rpx; color: #888; font-size: 22.5rpx; letter-spacing: .3rpx; }
.dates { gap: 11rpx; margin: 52rpx 0 0 -1rpx; }
.support { position: absolute; top: 725rpx; right: -14rpx; width: 101rpx; height: 101rpx; border: 1rpx solid #fce2d4; border-radius: 50%; background: #fdf8f1; box-shadow: 0 8rpx 26rpx #b3502b32; }
.support image { width: 55rpx; height: 56rpx; }
.extra { margin-top: 244rpx; }
.extra-title { gap: 24rpx; color: #ad9472; font-weight: 600; margin-bottom: 25rpx; }
.extra-title::before,.extra-title::after { content: ""; flex: 1; height: 2rpx; background: #e1d5c3; }
.extra-card { width: 48%; text-align: left; padding: 46rpx 32rpx; border-radius: 32rpx; background: radial-gradient(circle at 90% 45%,#a8d28c,transparent 45%),#fbf9ed; color: #526143; font-size: 35rpx; font-weight: 700; }
.game { background: radial-gradient(circle at 90% 50%,#b7a6e7 0 20%,transparent 20%),#f6ede0; color: #52368a; }
</style>
