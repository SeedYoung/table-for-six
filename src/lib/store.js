import { reactive } from 'vue'
import { api } from './api.mjs'

// A reactive mirror of what the data layer returned. Nothing here is a source of
// truth: every field is overwritten by the snapshot a call hands back.
export const state = reactive({
  city: '深圳', nickname: '微信用户', bio: '', orders: [], messages: [], events: [], cities: [],
  coupon: 'new', notify: true, communities: [], verified: false, realName: '', idTail: '',
  ready: false
})
export const nav = reactive({ tab: 0 })
export const toast = title => uni.showToast({ title, icon: 'none' })

function apply(slice) {
  if (!slice) return slice
  if (slice.account) Object.assign(state, slice.account)
  if (slice.orders) state.orders = slice.orders
  if (slice.messages) state.messages = slice.messages
  if (slice.events) state.events = slice.events
  if (slice.cities) state.cities = slice.cities
  return slice
}
// A failed call should surface as a toast, not as an unhandled rejection.
async function run(promise, fallback) {
  try {
    return apply(await promise)
  } catch (error) {
    toast(error.message || '操作失败')
    return fallback
  }
}

export async function refresh() {
  try {
    const [account, list, orders, messages] = await Promise.all([
      api.getAccount(), api.listEvents(state.city), api.listOrders(), api.listMessages()
    ])
    Object.assign(state, account)
    state.events = list.events
    state.cities = list.cities
    state.orders = orders.orders
    state.messages = messages.messages
    state.ready = true
  } catch (error) {
    toast(error.message || '加载失败')
  }
}

export const setCity = city => run(api.setCity(city))
export const setNotify = value => run(api.setNotify(value))
export const saveProfile = patch => run(api.updateProfile(patch))
export const registerCommunity = city => run(api.registerCommunity(city))
export const unregisterCommunity = city => run(api.unregisterCommunity(city))
export const submitVerification = input => run(api.submitVerification(input))
export const clearVerification = () => run(api.clearVerification())

export async function claim() {
  const result = await run(api.claimCoupon())
  if (result?.claimed) toast('已领取 ¥20 新人券')
  else if (state.coupon === 'ready') toast('新人券已自动抵扣')
  return result
}
export async function book(input) {
  return run(api.createOrder(input))
}
export async function cancelOrder(order) {
  const result = await run(api.cancelOrder(order.id))
  if (result?.changed) toast(result.order.discount ? '已取消，优惠券已退回' : '已取消预约')
  return result
}
export async function readMessage(msg) {
  return run(api.readMessage(msg.id))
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
