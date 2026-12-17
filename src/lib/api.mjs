// The only door between the UI and its data. Every call is async and returns a
// snapshot of what changed, so replacing the local adapter with the WeChat cloud
// one is a one-line swap — no component reads storage or fixtures directly.
//
//   import { useAdapter } from './api.mjs'
//   import { cloudAdapter } from './adapter.cloud.mjs'
//   useAdapter(cloudAdapter)
import { localAdapter } from './adapter.local.mjs'

let adapter = localAdapter

export function useAdapter(next) {
  if (!next) throw new Error('缺少数据适配器')
  adapter = next
}
export function currentAdapter() {
  return adapter
}

const call = (method, ...args) => adapter[method](...args)

export const api = {
  // account and preferences
  getAccount: () => call('getAccount'),
  updateProfile: patch => call('updateProfile', patch),
  setCity: city => call('setCity', city),
  setNotify: value => call('setNotify', value),
  // catalogue and sessions
  listEvents: city => call('listEvents', city),
  getSession: query => call('getSession', query),
  // coupons
  claimCoupon: () => call('claimCoupon'),
  // orders
  listOrders: () => call('listOrders'),
  createOrder: input => call('createOrder', input),
  cancelOrder: id => call('cancelOrder', id),
  // messages
  listMessages: () => call('listMessages'),
  readMessage: id => call('readMessage', id),
  // tablemates
  getTablemates: orderId => call('getTablemates', orderId),
  // verification and communities
  submitVerification: input => call('submitVerification', input),
  clearVerification: () => call('clearVerification'),
  registerCommunity: city => call('registerCommunity', city),
  unregisterCommunity: city => call('unregisterCommunity', city),
  // clears local state; a real backend would not expose this
  reset: () => call('reset')
}
