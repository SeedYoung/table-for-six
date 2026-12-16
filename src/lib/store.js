import { reactive, watch } from 'vue'
import { reserve, cancel } from './events.mjs'

const key = 'tfs-local-v1'
export const state = reactive({
  city: '深圳', nickname: '微信用户', bio: '', orders: [], coupon: 'new',
  messages: [], notify: true, community: false, ...uni.getStorageSync(key)
})
watch(state, () => uni.setStorageSync(key, JSON.parse(JSON.stringify(state))), { deep: true, flush: 'post' })
export const nav = reactive({ tab: 0 })
export const toast = title => uni.showToast({ title, icon: 'none' })
export function claim() {
  if (state.coupon !== 'new') return
  state.coupon = 'ready'
  toast('已领取 ¥20 新人券')
}
function notify(title, order) {
  if (state.notify) state.messages.unshift({ title, orderId: order.id, text: order.name + ' · ' + order.time, read: false })
}
export function book(city, event, slot, guests) {
  const order = reserve(state, city, event, slot, guests)
  notify('预约成功', order)
  return order
}
export function cancelOrder(order) {
  if (cancel(state, order)) {
    notify('预约已取消', order)
    toast(order.discount ? '已取消，优惠券已退回' : '已取消预约')
  }
}
export const detailPath = (city, id, day) =>
  '/pages/detail/detail?city=' + encodeURIComponent(city) + '&id=' + id + '&day=' + day
export function openEvent(id, day, city = state.city) {
  uni.navigateTo({ url: detailPath(city, id, day) })
}
export function goHome(tab = 0) {
  nav.tab = tab
  if (getCurrentPages().length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/index/index' })
}
export function copy(value) {
  uni.setClipboardData({ data: String(value), fail: () => toast('复制失败，请手动复制') })
}
