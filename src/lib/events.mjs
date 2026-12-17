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
  }
]

export const slotKey = (city, event, slot) => [city, event.id, slot.day].join('-')

// A table seats about six. The strangers beside you are derived from the
// booking itself, so the same session always shows the same tablemates.
export const tableSize = 6
const faces = [
  ['阿May', '刚搬来这座城市'], ['小鹿', '周末在跑步'], ['大鹏', '爱找好吃的'],
  ['Nina', '做设计的'], ['老周', '手冲咖啡爱好者'], ['栗子', '猫奴一只'],
  ['阿哲', '刚学吉他'], ['Vivi', '骑行爱好者'], ['阿栋', '夜猫子'], ['夏夏', '喜欢逛市集']
]
export function tablemates(order) {
  // Seats taken by friends you bring yourself are not strangers.
  const seats = Math.max(0, tableSize - (order.guests || 1))
  const seed = order.key.split('').reduce((n, c) => n + c.charCodeAt(0), order.day)
  return Array.from({ length: seats }, (_, i) => {
    // 7 is coprime with faces.length, so a table never repeats a face.
    const [nickname, bio] = faces[(seed + i * 7) % faces.length]
    return { nickname, bio }
  })
}
export function quote(event, guests, coupon) {
  const amount = event.price * guests
  const discount = coupon === 'ready' ? 20 : 0
  return { amount, discount, total: amount - discount }
}
export function reserve(data, city, event, slot, guests, now = Date.now()) {
  // Sessions arrive from the data layer, so identify them by id rather than by
  // reference: a real backend hands over freshly built objects every time.
  const known = !!event && events.some(e => e.id === event.id)
  const offered = known && !!slot && event.slots.some(s => s.day === slot.day)
  if (!cities.includes(city) || !offered ||
    ![1, 2].includes(guests) || slot.count + guests > slot.capacity) {
    throw new Error('该场次暂不可预约')
  }
  const key = slotKey(city, event, slot)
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
