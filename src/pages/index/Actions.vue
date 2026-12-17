<template>
  <Sheet :title="title" @close="close">
    <template v-if="title === '选择城市'">
      <button v-for="city in state.cities" :key="city" class="sheet-line" :class="{ accent: state.city === city }" @tap="setCity(city).then(close)">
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
      <template v-if="tables.length">
        <view v-for="table in tables" :key="table.id" class="table">
          <view class="sheet-line strong">{{ table.name }}<text class="muted">{{ table.time }}</text></view>
          <view class="mates">
            <view v-for="mate in table.mates" :key="mate.nickname" class="mate">
              <view class="mate-face center">{{ mate.nickname.slice(0, 1) }}</view>
              <view class="mate-name">{{ mate.nickname }}</view>
              <view class="muted mate-bio">{{ mate.bio }}</view>
            </view>
          </view>
        </view>
        <view class="sheet-copy">每桌约 {{ seats }} 人，名单在活动开始前 24 小时解锁后确认。同桌资料为本地示例，未连接真实用户。</view>
        <button class="primary" @tap="emit('browse')">去发现活动</button>
      </template>
      <template v-else>
        <view class="sheet-copy">暂无同桌。参加活动后，可在这里回顾同桌记录。</view>
        <button class="primary" @tap="emit('browse')">去发现活动</button>
      </template>
    </template>
    <template v-else-if="title === '实名认证'">
      <template v-if="state.verified">
        <view class="sheet-line strong">{{ state.realName }}<text class="accent">已认证</text></view>
        <view class="sheet-line">证件号码<text>**** **** **** {{ state.idTail }}</text></view>
        <view class="sheet-copy">认证信息仅保存在本机，仅记录姓名与证件末四位，不会上传到任何服务器。</view>
        <button class="primary" @tap="close">知道了</button>
        <button class="cancel" @tap="clearVerified">撤销认证</button>
      </template>
      <template v-else>
        <view class="sheet-copy">填写姓名与证件号码完成本地实名登记，用于展示报名所需的身份信息。信息只保存在本机，不会上传，也不会用于真实购票或入场核验。</view>
        <text>真实姓名</text>
        <input v-model="realName" class="field" :maxlength="20" placeholder="与证件一致" />
        <text>证件号码</text>
        <input v-model="idNumber" class="field" type="idcard" :maxlength="18" placeholder="18 位居民身份证号码" />
        <button class="primary" @tap="verify">提交认证</button>
        <button class="cancel" @tap="close">稍后再说</button>
      </template>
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
      <view class="sheet-copy">登记后会在本机记下你的入群意向。体验版尚未连接真实微信群，二维码将在正式版开放后显示。</view>
      <view class="qr center">
        <image class="qr-art" src="/static/community.png" mode="aspectFit" />
        <view class="muted">微信群二维码 · 正式版开放</view>
      </view>
      <view v-if="state.communities.length" class="sheet-line">已登记城市<text class="accent">{{ state.communities.join('、') }}</text></view>
      <button v-if="joined" class="cancel" @tap="unregister">撤回 {{ state.city }} 的入群意向</button>
      <button v-else class="primary" @tap="register">登记 {{ state.city }} 入群意向</button>
    </template>
    <template v-else-if="title === '设置'">
      <button class="sheet-line" @tap="emit('show','个人主页')">编辑个人资料<view class="arrow" /></button>
      <button class="sheet-line" @tap="emit('show','选择城市')">活动城市<text>{{ state.city }}</text></button>
      <view class="sheet-line">接收站内预约消息<switch color="#d46036" :checked="state.notify" @change="setNotify($event.detail.value)" /></view>
      <view class="sheet-copy">Table for Six · 本地体验版 1.0</view>
    </template>
  </Sheet>
</template>
<script setup>
import { ref, computed } from 'vue'
import Sheet from '../../components/Sheet.vue'
import {
  state, toast, claim, cancelOrder, openEvent, setCity, saveProfile,
  submitVerification, clearVerification, registerCommunity, unregisterCommunity
} from '../../lib/store'
import { api } from '../../lib/api.mjs'
const props = defineProps({ title: String, order: Object })
const emit = defineEmits(['show','browse'])
const close = () => emit('show','')
const nickname = ref(state.nickname)
const bio = ref(state.bio)
const step = ref(0)
const faq = ref(-1)
const orders = computed(() => state.orders.filter(o => props.title === '我的订单' || !o.cancelled))
const tables = ref([]), seats = ref(6)
const realName = ref(''), idNumber = ref('')
const joined = computed(() => state.communities.includes(state.city))
async function loadTablemates() {
  const active = state.orders.filter(o => !o.cancelled)
  const results = await Promise.all(active.map(o => api.getTablemates(o.id).catch(() => null)))
  if (results[0]) seats.value = results[0].size
  tables.value = results.filter(Boolean).map(r => ({ ...r.order, mates: r.mates }))
}
if (props.title === '我的同桌') loadTablemates()
const guide = [
  { title: '挑选一场聚会', text: '在首页选好城市，看看哪天有空。你可以独自出发，也可以带一位朋友一起预约。' },
  { title: '赴约，找到你的那一桌', text: '预约后，在發現页查看活动时间。活动开始前 24 小时解锁地址，每桌约 6 人。' },
  { title: '从一个问题聊起', text: '试着问问同桌，最近一次让你开心的小事是什么？也可以打开首页的默契挑战，一起玩一轮。' }
]
const faqs = [
  { title: '可以一个人来吗？', text: '可以。确认预约前选择 1 人，或选 2 人和朋友一起来。' },
  { title: '在哪里查看订单？', text: '打开「我的」中的「我的订单」，点击订单查看预约详情。' },
  { title: '如何取消预约？', text: '在预约详情中选择取消预约。活动开始前 28 小时可免费取消。体验版不会产生实际费用。' },
  { title: '优惠券怎么用？', text: '首次预约前领取新人券，确认时会自动减免 20 元。' }
]
async function save() {
  const result = await saveProfile({ nickname: nickname.value, bio: bio.value })
  if (result) close()
}
function askCancel() {
  uni.showModal({title: '取消预约', content: '确认取消这场模拟预约吗？', confirmText: '确认取消', cancelText: '保留', confirmColor: '#d46036',
    success: ({confirm}) => { if (confirm) { cancelOrder(props.order); close() } }
  })
}
async function verify() {
  const result = await submitVerification({ name: realName.value, idNumber: idNumber.value })
  if (!result?.account?.verified) return
  realName.value = ''
  idNumber.value = ''
  toast('实名认证已通过')
}
async function clearVerified() {
  const result = await clearVerification()
  if (!result) return
  toast('已撤销实名认证')
  close()
}
async function register() {
  if (await registerCommunity(state.city)) toast('已登记 ' + state.city + ' 入群意向')
}
async function unregister() {
  if (await unregisterCommunity(state.city)) toast('已撤回意向')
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
.table { padding-bottom: 18rpx; }
.mates { display: flex; flex-wrap: wrap; gap: 16rpx; padding: 20rpx 0 4rpx; }
.mate { display: flex; flex-direction: column; align-items: center; gap: 8rpx; width: 29%; }
.mate-face { width: 78rpx; height: 78rpx; border-radius: 50%; background: linear-gradient(135deg,#f2e4d0,#e6d2b8); color: #6a5745; font-weight: 700; font-size: 28rpx; border: 4rpx solid white; box-shadow: 0 6rpx 20rpx #45301e14; }
.mate-name { font-size: 23rpx; font-weight: 600; }
.mate-bio { font-size: 19rpx; line-height: 1.3; text-align: center; }
.qr { flex-direction: column; gap: 14rpx; border: 2rpx dashed #ded4c8; border-radius: 28rpx; padding: 36rpx; margin: 8rpx 0 24rpx; background: #faf6f0; }
.qr-art { width: 148rpx; height: 148rpx; opacity: .5; }
</style>
