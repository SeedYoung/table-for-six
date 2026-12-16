<template>
  <Sheet :title="title" @close="close">
    <template v-if="title === '选择城市'">
      <button v-for="city in cities" :key="city" class="sheet-line" :class="{ accent: state.city === city }" @tap="state.city = city; close()">
        {{ city }}<text v-if="state.city === city">当前城市</text>
      </button>
    </template>
    <template v-else-if="title === '新手指引'">
      <image class="guide-art" :src="step === 1 ? '/static/dinner.png' : '/static/drink.png'" mode="aspectFill" />
      <view class="step"><text class="accent">0{{ step + 1 }} / 03　</text>{{ guide[step].title }}</view>
      <view class="sheet-copy">{{ guide[step].text }}</view>
      <button class="primary" @tap="step < 2 ? step++ : emit('browse')">{{ step === 2 ? '去发现活动' : '下一步' }}</button>
    </template>
    <template v-else-if="title === '默契挑战'">
      <view class="step">说到「{{ topics[round] }}」，你会想到什么？</view>
      <template v-if="turn < 2">
        <view class="sheet-copy">{{ turn ? '请把手机交给朋友，写下 TA 的答案。' : '先写下你的答案，再让朋友来猜。' }}</view>
        <input :key="turn" v-model="answer" class="field" :maxlength="14" placeholder="输入一个词" @confirm="submit" />
        <button class="primary" @tap="submit">{{ turn ? '揭晓答案' : '藏好答案' }}</button>
      </template>
      <template v-else>
        <view class="result">{{ first }} {{ first === answer ? '=' : '≠' }} {{ answer }}</view>
        <view class="sheet-copy">{{ first === answer ? '心有灵犀！' : '词不一样，一起去跑步吧！' }}</view>
        <button class="primary" @tap="turn=0; answer=''; round=(round+1)%topics.length">再来一轮</button>
      </template>
    </template>
    <template v-else-if="title === '个人主页'">
      <text>昵称</text><input v-model="nickname" class="field" :maxlength="10" placeholder="请输入昵称" />
      <text>个人签名</text><input v-model="bio" class="field" :maxlength="20" placeholder="一句话介绍你自己" />
      <button class="primary" @tap="save">保存</button>
    </template>
    <template v-else-if="title === '我的同桌'">
      <view class="sheet-copy">暂无同桌。参加活动后，可在这里回顾同桌记录。</view>
      <button class="primary" @tap="emit('browse')">去发现活动</button>
    </template>
    <template v-else-if="title === '实名认证'">
      <view class="sheet-copy">当前为本地体验版，暂未接入微信实名认证。你可以直接体验模拟预约，无需提交身份信息。</view>
      <button class="primary" @tap="close">知道了</button>
    </template>
    <template v-else-if="title === '我的活动' || title === '我的订单'">
      <view v-if="!orders.length" class="sheet-copy">{{ title === '我的活动' ? '暂无待赴约的活动' : '暂无订单' }}</view>
      <button v-for="item in orders" :key="item.id" class="sheet-line" @tap="emit('show','预约详情',item)">
        <view class="order"><view class="strong">{{ item.name }}</view>{{ item.time }}</view>
        <text class="accent">{{ item.cancelled ? '已取消' : '已预约' }}</text>
      </button>
      <button v-if="!orders.length" class="primary" @tap="emit('browse')">去发现活动</button>
    </template>
    <template v-else-if="title === '预约详情' && order">
      <view class="sheet-line strong">{{ order.name }}<text class="accent">{{ order.cancelled ? '已取消' : '已预约' }}</text></view>
      <view class="sheet-line">活动时间<text>{{ order.time }}</text></view>
      <view class="sheet-line">人数及总价<text>{{ order.guests }} 人 · ¥{{ order.total }}</text></view>
      <view class="sheet-copy">模拟订单 {{ order.id }}，未实际扣款。</view>
      <button class="primary" @tap="openEvent(order.eventId, order.day, order.city); close()">查看活动</button>
      <button v-if="!order.cancelled" class="cancel" @tap="askCancel">取消预约</button>
    </template>
    <template v-else-if="title === '礼券卡包'">
      <view class="coupon between"><text>¥20</text><view>新人专享<view>首次报名立减</view></view></view>
      <button v-if="state.coupon === 'new'" class="primary" @tap="claim">立即领取</button>
      <button v-else-if="state.coupon === 'ready'" class="primary" @tap="emit('browse')">去使用</button>
      <view v-else class="muted">已使用或已完成首次预约</view>
    </template>
    <template v-else-if="title === '帮助与服务'">
      <view v-for="(q,i) in faqs" :key="q.title">
        <button class="sheet-line" @tap="faq = faq === i ? -1 : i">{{ q.title }}<text>{{ faq === i ? '−' : '+' }}</text></button>
        <view v-if="faq === i" class="sheet-copy">{{ q.text }}</view>
      </view>
      <button class="sheet-line" @tap="emit('show','新手指引')">新手指引<view class="arrow" /></button>
      <!-- #ifdef MP-WEIXIN -->
      <button class="primary" open-type="contact">联系微信客服</button>
      <!-- #endif -->
    </template>
    <template v-else-if="title === '加入社群'">
      <view class="step">{{ state.city }} · Table for Six</view>
      <view class="sheet-copy">在本机记录你的入群意向。体验版暂未连接真实微信群。</view>
      <button class="primary" @tap="state.community = state.community === state.city ? '' : state.city">{{ state.community === state.city ? '撤回意向' : '登记入群意向' }}</button>
    </template>
    <template v-else-if="title === '设置'">
      <button class="sheet-line" @tap="emit('show','个人主页')">编辑个人资料<view class="arrow" /></button>
      <button class="sheet-line" @tap="emit('show','选择城市')">活动城市<text>{{ state.city }}</text></button>
      <view class="sheet-line">接收站内预约消息<switch color="#d46036" :checked="state.notify" @change="state.notify = $event.detail.value" /></view>
      <view class="sheet-copy">Table for Six · 本地体验版 1.0</view>
    </template>
  </Sheet>
</template>
<script setup>
import { ref, computed } from 'vue'
import Sheet from '../../components/Sheet.vue'
import { state, toast, claim, cancelOrder, openEvent } from '../../lib/store'
import { cities } from '../../lib/events.mjs'
const props = defineProps({ title: String, order: Object })
const emit = defineEmits(['show','browse'])
const close = () => emit('show','')
const nickname = ref(state.nickname)
const bio = ref(state.bio)
const step = ref(0)
const faq = ref(-1)
const orders = computed(() => state.orders.filter(o => props.title === '我的订单' || !o.cancelled))
const guide = [
  { title: '挑选一场聚会', text: '在发现页选好城市，看看哪天有空。你可以独自出发，也可以带一位朋友一起预约。' },
  { title: '赴约，找到你的那一桌', text: '预约后，在赴约页查看活动时间。活动开始前 24 小时解锁地址，每桌约 6 人。' },
  { title: '从一个问题聊起', text: '试着问问同桌，最近一次让你开心的小事是什么？也可以打开首页的默契挑战，一起玩一轮。' }
]
const faqs = [
  { title: '可以一个人来吗？', text: '可以。确认预约前选择 1 人，或选 2 人和朋友一起来。' },
  { title: '在哪里查看订单？', text: '打开「我的」中的「我的订单」，点击订单查看预约详情。' },
  { title: '如何取消预约？', text: '在预约详情中选择取消预约。活动开始前 28 小时可免费取消。体验版不会产生实际费用。' },
  { title: '优惠券怎么用？', text: '首次预约前领取新人券，确认时会自动减免 20 元。' }
]
function save() {
  if (!nickname.value.trim()) return toast('请输入昵称')
  state.nickname = nickname.value.trim()
  state.bio = bio.value.trim()
  close()
}
function askCancel() {
  uni.showModal({title: '取消预约', content: '确认取消这场模拟预约吗？', confirmText: '确认取消', cancelText: '保留', confirmColor: '#d46036',
    success: ({confirm}) => { if (confirm) { cancelOrder(props.order); close() } }
  })
}
const topics = ['绿色的动物', '圆形的水果', '夏天的饮料', '海边', '深夜小吃']
const round = ref(0), turn = ref(0), first = ref(''), answer = ref('')
function submit() {
  answer.value = answer.value.trim()
  if (!answer.value) return toast('请写下答案')
  if (!turn.value) { first.value = answer.value; answer.value = '' }
  turn.value++
}
</script>
<style scoped>
.guide-art { width: 100%; height: 300rpx; border-radius: 36rpx; margin-bottom: 26rpx; }
.step { font-size: 30rpx; font-weight: bold; }
.coupon,.result { padding: 40rpx; border-radius: 24rpx; background: #fce6d7; color: #c55127; margin: 24rpx 0; overflow-wrap: anywhere; }
.result,.coupon text { font-size: 46rpx; font-weight: bold; }
.order { text-align: left; margin: 20rpx 0; }
.cancel { margin: 28rpx auto 0; color: #947c71; }
</style>
