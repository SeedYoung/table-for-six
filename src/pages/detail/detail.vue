<template>
  <view class="screen detail">
    <template v-if="session">
      <view v-if="event.id === 'drink'" class="poster"><image class="hero" src="/static/hero.jpg" /></view>
      <view v-else class="hero dinner">
        <image class="hero" :src="'/static/' + event.id + '.png'" mode="aspectFill" />
        <view class="dinner-title"><text>Table for Six</text><view>{{ event.name }}</view></view>
      </view>
      <view class="fixed controls" :class="{ scrolled }">
        <TopBar @home="goHome(0)" @help="notice">
          <view class="between buttons">
            <button class="glass center" aria-label="返回" @tap="back"><view class="arrow" /></button>
            <!-- #ifdef MP-WEIXIN -->
            <button class="glass center" open-type="share" aria-label="分享"><image src="/static/share.png" /></button>
            <!-- #endif -->
            <!-- #ifdef H5 -->
            <button class="glass center" aria-label="分享" @tap="share"><image src="/static/share.png" /></button>
            <!-- #endif -->
          </view>
        </TopBar>
      </view>
      <view class="content">
        <view class="offer between" @tap="getCoupon">
          <image src="/static/voucher.png" />
          <view class="offer-text">{{ state.coupon === 'new' ? '领取优惠券，首次报名立减' : state.coupon === 'ready' ? '新人券已领取，本单立减' : '新人专享优惠已结束' }}<text v-if="state.coupon !== 'used'" class="accent"> ¥20</text></view>
          <button class="collect center" :disabled="state.coupon === 'used'">{{ state.coupon === 'new' ? '领券' : state.coupon === 'ready' ? '已领' : '已用' }}<view v-if="state.coupon === 'new'" class="arrow" /></button>
        </view>

        <view class="panel overview">
          <view class="title">{{ title }}</view>
          <view class="sub">盛夏之际，来Table for Six认识新朋友吧～</view>
          <view class="tags row">
            <view v-for="tag in tags" :key="tag.icon" class="row"><image :src="'/static/'+tag.icon+'.png'" />{{ tag.name }}</view>
          </view>
        </view>

        <view class="panel sessions">
          <view class="section-title">选择场次</view>
          <view class="row options">
            <button class="date past" disabled><text class="day">12月16日 今天</text><text>已截止</text></button>
            <button v-for="s in event.slots" :key="s.day" :class="['date',{ chosen: day === s.day }]" @tap="day = s.day">
              <text class="day">{{ s.hint || s.week }}</text><text>12月{{ s.day }}日</text>
            </button>
          </view>
          <view class="details">
            <view class="row"><image class="meta" src="/static/watch.png" />12月{{ slot.day }}日 {{ slot.week }} {{ event.time }}</view>
            <view class="row place"><image class="meta" src="/static/place.png" />{{ city }}市中心{{ event.place }} · 开始前 24 小时解锁详细地址</view>
            <view class="row"><image class="meta" src="/static/people.png" /><image class="faces" src="/static/guests.png" />{{ slot.count }} / {{ slot.capacity }} 人已报名</view>
          </view>
        </view>

        <view class="panel more">
          <view class="section-title">活动详情</view>
          <view class="story row">
            <view class="story-copy"><view class="strong">一桌六人，盲盒相遇</view>从一句「你好」开始，<br/>认识同城的新朋友。</view>
            <image :src="'/static/'+event.id+'.png'" mode="aspectFill" />
          </view>
          <view class="sheet-copy">选好场次，带着好奇心来赴约。我们会安排每桌约 6 人，一起{{ event.id === 'drink' ? '举杯聊聊近况' : '分享一顿晚餐' }}。可以独自参加，也可以邀请一位朋友同行。</view>
          <view class="strong">预约须知</view>
          <view class="sheet-copy">预约后可在「發現」中查看记录。活动开始前 28 小时可免费取消。{{ event.id === 'drink' ? '酒局仅限成年人参加，可选择无酒精饮品。' : '' }}</view>
        </view>
      </view>

      <!-- #ifdef H5 -->
      <view class="fixed home-indicator"></view>
      <!-- #endif -->
      <view class="fixed checkout between">
        <view class="price-area">
          <view class="price"><text>¥</text>{{ bill.total }}</view>
          <view class="policy">开始前 <text class="accent">28 小时</text>免费取消</view>
        </view>
        <view class="party">
          <view>可与朋友一起</view>
          <view class="toggle row">
            <button v-for="n in [1,2]" :key="n" :disabled="!!existing" :class="['center',{ picked: guests === n }]" @tap="quantity = n">{{ n }} 人</button>
          </view>
        </view>
        <button class="primary reserve" @tap="existing ? goHome(1) : confirming = true">{{ existing ? '查看预约' : '确认预约' }}</button>
      </view>
      <Sheet v-if="confirming" title="确认预约" @close="confirming = false">
        <view class="sheet-line strong">{{ city }}{{ event.name }}<text>12月{{ day }}日 {{ slot.week }} {{ event.time }}</text></view>
        <view class="sheet-line">预约人数<text>{{ guests }} 人 × ¥{{ event.price }}</text></view>
        <view v-if="bill.discount" class="sheet-line">新人优惠券<text class="accent">− ¥20</text></view>
        <button v-else-if="state.coupon === 'new'" class="sheet-line accent" @tap="getCoupon">领取新人券，立减 ¥20<view class="arrow" /></button>
        <view class="sheet-line strong">合计<text class="accent">¥{{ bill.total }}</text></view>
        <view class="sheet-copy">本次为模拟预约，仅保存至本机，不会扣款或占用真实名额。</view>
        <button class="primary" @tap="confirm">确认模拟预约</button>
      </Sheet>
      <Sheet v-if="success" title="预约成功" @close="success = false">
        <view class="step strong">{{ city }}{{ event.name }} · {{ guests }} 人</view>
        <view class="sheet-copy">12月{{ day }}日 {{ slot.week }} {{ event.time }}<br/>模拟订单已保存，可在「發現」查看。</view>
        <button class="primary" @tap="goHome(1)">查看预约</button>
      </Sheet>
    </template>
    <view v-else class="pending center">加载中…</view>
  </view>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad, onPageScroll, onShareAppMessage } from '@dcloudio/uni-app'
import TopBar from '../../components/TopBar.vue'
import Sheet from '../../components/Sheet.vue'
import { state, claim, book, toast, copy, detailPath, goHome } from '../../lib/store'
import { api } from '../../lib/api.mjs'
const tags = [{icon:'shield',name:'退款无忧'},{icon:'check',name:'实名认证'},{icon:'group',name:'每桌约6人'}]
const city = ref(state.city), eventId = ref('drink'), day = ref(19), quantity = ref(1)
const confirming = ref(false), success = ref(false), scrolled = ref(false)
const session = ref(null)
// The session (counts, price, discount, existing order) is owned by the data
// layer — the page only renders what came back.
let seq = 0
async function load() {
  const mine = ++seq
  try {
    const next = await api.getSession({
      city: city.value, eventId: eventId.value, day: day.value, guests: quantity.value
    })
    if (mine !== seq) return
    session.value = next
    city.value = next.city
  } catch (error) {
    if (mine === seq) toast(error.message || '加载失败')
  }
}
// Re-quote whenever the party changes or the coupon state moves.
watch([city, eventId, day, quantity, () => state.coupon], load)
const event = computed(() => session.value?.event)
const slot = computed(() => session.value?.slot)
const existing = computed(() => session.value?.existing)
const guests = computed(() => session.value?.guests || quantity.value)
const bill = computed(() => session.value?.bill || { total: 0, discount: 0 })
const title = computed(() => event.value
  ? event.value.name + '(' + city.value + ') - 12/' + slot.value.day + ' ' + slot.value.week + (slot.value.edition || '')
  : 'Table for Six')
const path = computed(() => detailPath(city.value, eventId.value, day.value))
onLoad(async query => {
  if (query.city) {
    try {
      const value = decodeURIComponent(query.city)
      if (state.cities.includes(value)) city.value = value
    } catch { /* Keep the local city for malformed shared links. */ }
  }
  if (query.id) eventId.value = String(query.id)
  if (Number(query.day)) day.value = Number(query.day)
  await load()
  // A link to a session that is not on offer falls back to the first one.
  if (!session.value) {
    eventId.value = 'drink'
    await load()
  }
  if (session.value) day.value = session.value.slot.day
})
onPageScroll(e => { scrolled.value = e.scrollTop > 125 })
onShareAppMessage(() => ({ title: title.value, path: path.value }))
function back() {
  if (getCurrentPages().length > 1) uni.navigateBack()
  else goHome()
}
// #ifdef H5
function share() { copy(location.href.split('#')[0] + '#' + path.value) }
// #endif
function notice() { uni.showModal({ title:'帮助与服务', content:'在「我的」中查看订单与帮助，活动开始前 28 小时可免费取消。', showCancel:false }) }
function getCoupon() { claim() }
async function confirm() {
  if (!confirming.value) return
  confirming.value = false
  const result = await book({
    city: city.value, eventId: eventId.value, day: day.value, guests: guests.value
  })
  if (result?.order) {
    success.value = true
    await load()
  }
}
</script>
<style scoped>
.detail { background: #fef7ee; padding-bottom: calc(156rpx + var(--safe)); }
.pending { min-height: 100vh; color: #9a938a; font-size: 25rpx; }
.poster,.dinner { height: 540rpx; background: #ffd8b5; }
.hero { width: 100%; height: 500rpx; display: block; }
.dinner { position: relative; }
.dinner-title { position: absolute; top: 245rpx; left: 50rpx; color: #fff; font-size: 61rpx; font-weight: 700; text-shadow: 0 2rpx 10rpx #46371dc7; }
.dinner-title text { font-size: 32rpx; }
.controls { top: 0; padding-bottom: 12rpx; transition: background .2s; }
.scrolled { background: #fff8efec; backdrop-filter: blur(12px); }
.buttons { flex: 1; margin-left: 23rpx; }
.glass { width: 62rpx; height: 62rpx; background: #ffffff9c; backdrop-filter: blur(14px); border-radius: 50%; border: 2rpx solid #23100410; }
.glass .arrow { width: 20rpx; height: 20rpx; border-width: 0 4rpx 4rpx 0; border-width: 0 max(2px,4rpx) max(2px,4rpx) 0; transform: rotate(135deg); margin-left: 9rpx; }
.glass image { width: 30rpx; height: 30rpx; }
.content { margin-top: -50rpx; position: relative; background: #fef7ee; border-radius: 50rpx 50rpx 0 0; }
.offer { height: 96rpx; padding: 0 44rpx 0 46rpx; }
.offer image { width: 148rpx; height: 47rpx; }
.offer-text { font-size: 22.5rpx; letter-spacing: .4rpx; font-weight: bold; flex: 1; padding-left: 14rpx; color: #48352b; white-space: nowrap; }
.offer-text text { font-size: 29rpx; }
.collect { background: var(--action); color: white; font-size: 23rpx; height: 60rpx; width: 116rpx; border-radius: 35rpx; font-weight: bold; }
.collect .arrow { margin-left: 5rpx; width: 12rpx; height: 12rpx; }
.overview { padding-top: 35rpx; padding-bottom: 29rpx; }
.title { font-weight: 750; letter-spacing: 1rpx; font-size: 36rpx; line-height: 51rpx; }
.sub { font-size: 22rpx; color: #747e7b; margin-top: 10rpx; line-height: 32rpx; }
.tags { gap: 10rpx; margin-top: 20rpx; }
.tags .row { background: #f5eee4; color: #796955; height: 44rpx; padding: 0 11rpx; border-radius: 14rpx; font-size: 20rpx; }
.tags image { width: 23rpx; height: 23rpx; margin-right: 6rpx; }
.sessions,.more { padding-top: 36rpx; }
.section-title { font-size: 29rpx; font-weight: 500; line-height: 40rpx; margin-bottom: 22rpx; }
.options { gap: 11rpx; padding-bottom: 26rpx; border-bottom: 1rpx solid #f1ede8; }
.options .date { border-width: 1rpx; }
.options .chosen,.chosen .day,.picked { color: white; background: var(--action); border-color: var(--action); }
.past,.past .day { color: #b9b1a6; background: #f4f1ed; }
.toggle button[disabled] { color: #756d65; background: transparent; }
.toggle .picked[disabled] { color: white; background: var(--action); }
.past[disabled] { background: #f4f1ed; color: #b9b1a6; width: 160rpx; font-size: 21rpx; border-color: #eeeae6; }
.details { margin-top: 30rpx; color: #413c36; font-size: 23rpx; }
.details .row { margin-top: 25rpx; line-height: 31rpx; }
.details .row:first-child { margin-top: 0; }
.meta { width: 30rpx; height: 30rpx; margin-right: 14rpx; }
.details .place { font-size: 21.5rpx; letter-spacing: .3rpx; }
.faces { width: 160rpx; height: 53rpx; margin-right: 18rpx; }
.more .section-title { margin-bottom: 26rpx; }
.story { background: #fffbef; color: #ac542d; }
.story-copy { flex: 1; font-size: 22rpx; padding-left: 26rpx; line-height: 1.8; }
.story-copy .strong { font-size: 30rpx; }
.story image { height: 240rpx; width: 216rpx; border-radius: 140rpx 0 0 140rpx; }
.checkout { bottom: 0; background: white; padding: 15rpx 27rpx calc(var(--safe) + 25rpx) 23rpx; align-items: flex-start; }
.price-area { width: 271rpx; padding-top: 2rpx; }
.price { font-size: 39rpx; font-weight: 750; line-height: 55rpx; font-family: Arial, sans-serif; }
.price text { font-size: 21rpx; line-height: 1; font-weight: 500; }
.policy { font-size: 21rpx; color: #8a8988; line-height: 33rpx; }
.party { color: #aaa; text-align: center; font-size: 21rpx; line-height: 28rpx; }
.toggle { margin-top: 6rpx; background: #f4f1ed; border-radius: 40rpx; width: 160rpx; height: 60rpx; padding: 2rpx; color: #1b1a19; }
.toggle button { flex: 1; height: 100%; border-radius: 40rpx; font-size: 23rpx; }
.toggle .picked { font-weight: bold; }
.reserve { background: var(--action); font-size: 29rpx; font-weight: 700; width: 239rpx; height: 91rpx; }
</style>
