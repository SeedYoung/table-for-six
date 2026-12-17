import test from 'node:test'
import assert from 'node:assert/strict'
import { createLocalAdapter } from '../src/lib/adapter.local.mjs'
import { createCloudAdapter } from '../src/lib/adapter.cloud.mjs'

// A memory-backed local adapter stands in for the cloud function, translating
// the (action, payload) envelope the real cloud function receives.
function bridge(local) {
  const payload = p => p || {}
  return {
    getAccount: () => local.getAccount(),
    updateProfile: patch => local.updateProfile(patch),
    setCity: city => local.setCity(payload(city).city),
    setNotify: value => local.setNotify(payload(value).value),
    listEvents: city => local.listEvents(payload(city).city),
    getSession: query => local.getSession(payload(query)),
    claimCoupon: () => local.claimCoupon(),
    listOrders: () => local.listOrders(),
    createOrder: input => local.createOrder(payload(input)),
    cancelOrder: id => local.cancelOrder(payload(id).id),
    listMessages: () => local.listMessages(),
    readMessage: id => local.readMessage(payload(id).id),
    getTablemates: orderId => local.getTablemates(payload(orderId).orderId),
    submitVerification: input => local.submitVerification(payload(input)),
    clearVerification: () => local.clearVerification(),
    registerCommunity: city => local.registerCommunity(payload(city).city),
    unregisterCommunity: city => local.unregisterCommunity(payload(city).city),
    reset: () => local.reset()
  }
}
function memory() {
  let blob = ''
  return { read: () => (blob ? JSON.parse(blob) : ''), write: db => { blob = JSON.stringify(db) }, clear: () => { blob = '' } }
}
function tick() { let n = 0; return () => 100 + ++n }
// Routes cloud calls to a local adapter, mimicking the cloud function's actions.
const cloudOver = local => {
  const table = bridge(local)
  return createCloudAdapter((action, payload) => {
    if (!table[action]) throw new Error('未知操作：' + action)
    return Promise.resolve(table[action](payload || {}))
  })
}
const localFor = () => createLocalAdapter(memory(), tick())

test('every adapter method maps to a cloud action', async () => {
  const seen = []
  const adapter = createCloudAdapter((action, payload) => {
    seen.push([action, payload])
    return Promise.resolve(null)
  })
  const expected = {
    getAccount: 'getAccount',
    updateProfile: 'updateProfile',
    setCity: 'setCity',
    setNotify: 'setNotify',
    listEvents: 'listEvents',
    getSession: 'getSession',
    claimCoupon: 'claimCoupon',
    listOrders: 'listOrders',
    createOrder: 'createOrder',
    cancelOrder: 'cancelOrder',
    listMessages: 'listMessages',
    readMessage: 'readMessage',
    getTablemates: 'getTablemates',
    submitVerification: 'submitVerification',
    clearVerification: 'clearVerification',
    registerCommunity: 'registerCommunity',
    unregisterCommunity: 'unregisterCommunity',
    reset: 'reset'
  }
  assert.deepEqual(Object.keys(adapter).sort(), Object.keys(expected).sort())
  for (const method of Object.keys(expected)) {
    seen.length = 0
    await adapter[method]('x')
    assert.equal(seen[0][0], expected[method], method)
  }
})

test('the cloud adapter is a drop-in for the local one', async () => {
  const local = localFor()
  const cloud = cloudOver(local)

  // A booking made through the cloud adapter is visible through the plain one.
  const { order } = await cloud.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 2 })
  assert.equal(order.name, '深圳盲盒酒局')
  assert.equal((await local.listOrders()).orders[0].id, order.id)

  const session = await cloud.getSession({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
  assert.equal(session.existing.id, order.id)
  assert.equal(session.bill.total, order.total)

  assert.equal((await cloud.getTablemates(order.id)).mates.length, 4)
  assert.equal((await cloud.listEvents('深圳')).events[0].slots[0].count, 107)

  const cancelled = await cloud.cancelOrder(order.id)
  assert.equal(cancelled.changed, true)
  assert.equal((await cloud.listEvents('深圳')).events[0].slots[0].count, 105)
})

test('account and verification round-trip through the cloud adapter', async () => {
  const cloud = cloudOver(localFor())
  assert.equal((await cloud.getAccount()).city, '深圳')

  await cloud.setCity('上海')
  assert.equal((await cloud.getAccount()).city, '上海')

  await cloud.updateProfile({ nickname: '阿May', bio: '刚搬来' })
  assert.deepEqual(
    [(await cloud.getAccount()).nickname, (await cloud.getAccount()).bio], ['阿May', '刚搬来'])

  const verified = await cloud.submitVerification({ name: '张三', idNumber: '440301199003078117' })
  assert.equal(verified.account.verified, true)
  assert.equal(verified.account.idTail, '8117')

  await cloud.registerCommunity('上海')
  assert.deepEqual((await cloud.getAccount()).communities, ['上海'])
})

test('messages are read through the cloud adapter', async () => {
  const cloud = cloudOver(localFor())
  const { order } = await cloud.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
  const inbox = (await cloud.listMessages()).messages
  assert.equal(inbox[0].read, false)
  const read = await cloud.readMessage(inbox[0].id)
  assert.equal(read.messages[0].read, true)
  assert.equal(read.orderId, order.id)
})
