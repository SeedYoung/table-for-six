// Fixture dates follow the reference's December 16, 2026 snapshot.
export const cities = ['深圳', '广州', '上海', '北京', '杭州', '成都']
export const events = [
  {
    id: 'drink', name: '盲盒酒局', place: '酒吧', time: '20:30', price: 118,
    slots: [
      { day: 19, week: '周六', count: 105, capacity: 132, edition: '加量版' },
      { day: 23, week: '周三', count: 68, capacity: 96 },
      { day: 30, week: '周三', count: 43, capacity: 84 }
    ]
  },
  {
    id: 'dinner', name: '盲盒饭局', place: '餐厅', time: '19:00', price: 98,
    slots: [{ day: 17, week: '周四', hint: '明天', count: 40, capacity: 48 }]
  }
]

export const slotKey = (city, event, slot) => [city, event.id, slot.day].join('-')
export function quote(event, guests, coupon) {
  const amount = event.price * guests
  const discount = coupon === 'ready' ? 20 : 0
  return { amount, discount, total: amount - discount }
}
export function reserve(data, city, event, slot, guests, now = Date.now()) {
  const key = slotKey(city, event, slot)
  if (!cities.includes(city) || !events.includes(event) || !event.slots.includes(slot) ||
    ![1, 2].includes(guests) || slot.count + guests > slot.capacity) {
    throw new Error('该场次暂不可预约')
  }
  if (data.orders.some(o => o.key === key && !o.cancelled)) throw new Error('该场次已预约')
  const order = {
    key, id: String(now), name: city + event.name, city, eventId: event.id,
    day: slot.day, time: '12月' + slot.day + '日 ' + slot.week + ' ' + event.time,
    guests, ...quote(event, guests, data.coupon), cancelled: false
  }
  data.orders.unshift(order)
  data.coupon = 'used'
  return order
}
export function cancel(data, order) {
  if (!data.orders.includes(order) || order.cancelled) return false
  order.cancelled = true
  if (order.discount) data.coupon = 'ready'
  return true
}
