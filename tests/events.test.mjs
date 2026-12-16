import test from 'node:test'
import assert from 'node:assert/strict'
import { reserve, cancel, events, quote } from '../src/lib/events.mjs'

const [drink, dinner] = events
const [sat, wed] = drink.slots
const data = () => ({ coupon: 'ready', orders: [] })

test('one voucher per order, even for two guests', () => {
  assert.equal(quote(drink, 1, 'new').total, 118)
  assert.equal(quote(drink, 1, 'ready').total, 98)
  assert.deepEqual(quote(drink, 2, 'ready'), {amount:236, discount:20, total:216})
  assert.equal(quote(drink, 2, 'used').total, 236)
})
test('a reservation consumes the voucher and survives serialization', () => {
  const store = data()
  const order = reserve(store, '深圳', drink, sat, 2, 1)
  assert.equal(store.coupon, 'used')
  const restored = JSON.parse(JSON.stringify(store))
  assert.deepEqual(restored.orders[0], order)
  assert.equal(restored.orders[0].time, '12月19日 周六 20:30')
  assert.equal(reserve(restored, '深圳', drink, wed, 1, 2).discount, 0)
})
test('an active reservation blocks the same city and session only', () => {
  const store = data()
  reserve(store, '深圳', drink, sat, 1, 1)
  assert.throws(() => reserve(store, '深圳', drink, sat, 2), /已预约/)
  reserve(store, '上海', drink, sat, 1, 2)
  reserve(store, '深圳', dinner, dinner.slots[0], 1, 3)
  assert.equal(store.orders.length, 3)
})
test('cancelling twice cannot mint a second voucher', () => {
  const store = data()
  const first = reserve(store, '深圳', drink, sat, 1, 1)
  assert.equal(cancel(store,first),true)
  assert.equal(store.coupon,'ready')
  assert.equal(reserve(store, '深圳', drink, sat, 1, 2).total,98)
  assert.equal(cancel(store,first),false)
  assert.equal(store.coupon,'used')
})
test('a closed session or invalid party does not change local data', () => {
  const store = data()
  for (const args of [['深圳',drink,{day:16},1],['深圳',dinner,sat,1],['深圳',drink,sat,3],['深圳',drink,sat,0],['',drink,sat,1]]) {
    assert.throws(() => reserve(store, ...args),/暂不可预约/)
  }
  assert.deepEqual(store,data())
})
