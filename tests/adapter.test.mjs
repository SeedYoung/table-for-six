import test from 'node:test'
import assert from 'node:assert/strict'
import { createLocalAdapter } from '../src/lib/adapter.local.mjs'
import { api, useAdapter, currentAdapter } from '../src/lib/api.mjs'

// Stands in for uni's storage so the adapter can be exercised outside the app.
function memory() {
  let blob = ''
  return {
    read: () => (blob ? JSON.parse(blob) : ''),
    write: db => { blob = JSON.stringify(db) },
    clear: () => { blob = '' }
  }
}
function tick() { let n = 0; return () => 100 + ++n }
const fresh = () => {
  const storage = memory()
  return { storage, db: createLocalAdapter(storage, tick()) }
}
const drink = (list, id = 'drink') => list.events.find(e => e.id === id)
const day = (list, d) => drink(list).slots.find(s => s.day === d)

test('booking takes seats out of the session inventory', async () => {
  const { db } = fresh()
  const before = day(await db.listEvents('深圳'), 19)
  assert.equal(before.count, 105)

  await db.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 2 })
  assert.equal(day(await db.listEvents('深圳'), 19).count, 107)

  // Another city's inventory is untouched.
  assert.equal(day(await db.listEvents('上海'), 19).count, 105)
})

test('cancelling puts the seats back and returns the voucher', async () => {
  const { db } = fresh()
  await db.claimCoupon()
  const { order } = await db.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
  assert.equal(order.discount, 20)
  assert.equal(day(await db.listEvents('深圳'), 19).count, 106)

  const after = await db.cancelOrder(order.id)
  assert.equal(after.changed, true)
  assert.equal(after.order.cancelled, true)
  assert.equal(after.account.coupon, 'ready')
  assert.equal(day(await db.listEvents('深圳'), 19).count, 105)

  // Cancelling twice reports no change and cannot put the seats back again.
  const twice = await db.cancelOrder(order.id)
  assert.equal(twice.changed, false)
  assert.equal(day(await db.listEvents('深圳'), 19).count, 105)
})

test('a session already booked reports the existing order instead of re-quoting', async () => {
  const { db } = fresh()
  const { order } = await db.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 2 })
  const session = await db.getSession({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
  assert.equal(session.existing.id, order.id)
  assert.equal(session.guests, 2)
  assert.equal(session.bill.total, order.total)
  await assert.rejects(
    () => db.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 1 }), /已预约/)
})

test('a full session and an unknown one are both refused', async () => {
  const { db } = fresh()
  await assert.rejects(
    () => db.createOrder({ city: '深圳', eventId: 'nope', day: 19, guests: 1 }), /暂不可预约/)
  await assert.rejects(
    () => db.createOrder({ city: '深圳', eventId: 'drink', day: 16, guests: 1 }), /暂不可预约/)
  await assert.rejects(
    () => db.createOrder({ city: '火星', eventId: 'drink', day: 19, guests: 1 }), /暂不可预约/)
})

test('state survives a reload and legacy shapes migrate', async () => {
  const storage = memory()
  const first = createLocalAdapter(storage, tick())
  await first.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 2 })

  const second = createLocalAdapter(storage, tick())
  assert.equal((await second.listOrders()).orders.length, 1)
  assert.equal(day(await second.listEvents('深圳'), 19).count, 107)

  // A 1.0 blob with a single-city `community` folds into the list form.
  storage.clear()
  storage.write({ city: '上海', community: '上海', coupon: 'new', orders: [], messages: [] })
  const migrated = await createLocalAdapter(storage, tick()).getAccount()
  assert.deepEqual(migrated.communities, ['上海'])
  assert.equal(migrated.community, undefined)
})

test('messages follow the notify setting and can be marked read', async () => {
  const { db } = fresh()
  const { order } = await db.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
  const list = (await db.listMessages()).messages
  assert.equal(list[0].title, '预约成功')
  assert.equal(list[0].read, false)

  const read = await db.readMessage(list[0].id)
  assert.equal(read.messages[0].read, true)
  assert.equal(read.orderId, order.id)

  await db.setNotify(false)
  await db.cancelOrder(order.id)
  assert.equal((await db.listMessages()).messages.filter(m => m.title === '预约已取消').length, 0)
})

test('verification is validated before anything is stored', async () => {
  const { db } = fresh()
  await assert.rejects(() => db.submitVerification({ name: '张', idNumber: '440301199003078117' }), /真实姓名/)
  await assert.rejects(() => db.submitVerification({ name: '张三', idNumber: '440301199003078118' }), /证件号码/)

  const ok = await db.submitVerification({ name: '张三', idNumber: '440301199003078117' })
  assert.equal(ok.account.verified, true)
  assert.equal(ok.account.idTail, '8117')
  assert.equal(ok.account.realName, '张三')

  const cleared = await db.clearVerification()
  assert.equal(cleared.account.verified, false)
  assert.equal(cleared.account.idTail, '')
})

test('community intent is a set of cities, not a single flag', async () => {
  const { db } = fresh()
  await db.registerCommunity('深圳')
  await db.registerCommunity('上海')
  await db.registerCommunity('深圳')
  assert.deepEqual((await db.getAccount()).communities, ['深圳', '上海'])
  assert.deepEqual((await db.unregisterCommunity('深圳')).account.communities, ['上海'])
})

test('the api facade drives whatever adapter is registered', async () => {
  const previous = currentAdapter()
  const { db } = fresh()
  useAdapter(db)
  try {
    const { order } = await api.createOrder({ city: '深圳', eventId: 'drink', day: 19, guests: 1 })
    assert.equal((await api.listOrders()).orders[0].id, order.id)
    assert.equal((await api.getSession({ city: '深圳', eventId: 'drink', day: 19 })).existing.id, order.id)
    assert.equal((await api.getTablemates(order.id)).mates.length, 5)
  } finally {
    useAdapter(previous)
  }
})
