// Calls the `api` cloud function. Same contract as adapter.local.mjs, so the
// store and every component are untouched by the swap.
import { cloudEnv } from './cloud.config.mjs'

export function createCloudAdapter(call) {
  const r = (action, payload = {}) => call(action, payload)
  return {
    getAccount: () => r('getAccount'),
    updateProfile: patch => r('updateProfile', patch),
    setCity: city => r('setCity', { city }),
    setNotify: value => r('setNotify', { value }),
    listEvents: city => r('listEvents', { city }),
    getSession: query => r('getSession', query),
    claimCoupon: () => r('claimCoupon'),
    listOrders: () => r('listOrders'),
    createOrder: input => r('createOrder', input),
    cancelOrder: id => r('cancelOrder', { id }),
    listMessages: () => r('listMessages'),
    readMessage: id => r('readMessage', { id }),
    getTablemates: orderId => r('getTablemates', { orderId }),
    submitVerification: input => r('submitVerification', input),
    clearVerification: () => r('clearVerification'),
    registerCommunity: city => r('registerCommunity', { city }),
    unregisterCommunity: city => r('unregisterCommunity', { city }),
    reset: () => r('reset')
  }
}

// The cloud function answers { ok, data | message }; unwrap it into the plain
// promise the api facade expects.
export const cloudCall = (action, payload) =>
  uni.cloud.callFunction({ name: 'api', data: { action, payload } }).then(res => {
    const body = res && res.result
    if (!body || body.ok !== true) throw new Error((body && body.message) || '服务异常')
    return body.data
  })

export const cloudAdapter = createCloudAdapter(cloudCall)

// Returns false when no environment is configured, so the app keeps working
// from local storage until 云开发 is switched on.
export function initCloud() {
  if (!cloudEnv) return false
  uni.cloud.init({ env: cloudEnv, traceUser: true })
  return true
}
