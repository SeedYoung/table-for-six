// Local stand-in for the real service. It owns the same things a backend would
// own — session inventory, coupon state, order rules, messages — but keeps them
// in one storage blob instead of a database. Swapping it for the cloud adapter
// must not require touching any component.
import { cities, events, slotKey, quote, reserve, cancel, tablemates, tableSize } from './events.mjs'
import { checkRealName, checkIdNumber, idTail } from './verify.mjs'

const KEY = 'tfs-local-v1'
const defaults = {
  city: '深圳', nickname: '微信用户', bio: '', orders: [], messages: [], coupon: 'new',
  notify: true, communities: [], verified: false, realName: '', idTail: '', inventory: {}
}

// uni's storage is synchronous; wrapping it keeps the adapter signature async so
// a network-backed adapter can drop in without changing a single caller.
const uniStorage = {
  read: () => uni.getStorageSync(KEY),
  write: db => uni.setStorageSync(KEY, JSON.parse(JSON.stringify(db))),
  clear: () => uni.removeStorageSync(KEY)
}

export function createLocalAdapter(storage = uniStorage, now = Date.now) {
  const read = () => {
    const raw = storage.read()
    const db = JSON.parse(JSON.stringify({ ...defaults, ...(raw && typeof raw === 'object' ? raw : {}) }))
    // 1.0 betas stored a single city as `community`; fold it into the list.
    if (db.community) {
      if (!db.communities.includes(db.community)) db.communities.push(db.community)
      delete db.community
    }
    if (!db.inventory || typeof db.inventory !== 'object') db.inventory = {}
    // Messages predate ids; give the legacy ones a stable key.
    db.messages.forEach((m, i) => { if (!m.id) m.id = 'legacy-' + i + '-' + m.orderId })
    return db
  }
  const write = db => (storage.write(db), db)
  const account = db => ({
    city: db.city, nickname: db.nickname, bio: db.bio, coupon: db.coupon, notify: db.notify,
    communities: db.communities, verified: db.verified, realName: db.realName, idTail: db.idTail
  })

  // Session seats a local booking took, folded on top of the fixture counts.
  const withCounts = (city, db) => events.map(e => ({
    ...e,
    slots: e.slots.map(s => ({
      ...s, count: s.count + (db.inventory[slotKey(city, e, s)] || 0)
    }))
  }))
  const note = (db, title, order) => {
    if (!db.notify) return
    db.messages.unshift({
      id: order.id + '-' + (order.cancelled ? 'cancel' : 'book'),
      title, orderId: order.id, text: order.name + ' · ' + order.time, read: false
    })
  }

  return {
    async getAccount() {
      return account(read())
    },

    async listEvents(city) {
      const db = read()
      const town = cities.includes(city) ? city : db.city
      return { city: town, cities, events: withCounts(town, db) }
    },

    async setCity(city) {
      if (!cities.includes(city)) throw new Error('暂未开通该城市')
      const db = read()
      db.city = city
      write(db)
      return { account: account(db), events: withCounts(city, db) }
    },

    async setNotify(value) {
      const db = read()
      db.notify = !!value
      write(db)
      return { account: account(db) }
    },

    async updateProfile({ nickname, bio }) {
      const name = String(nickname ?? '').trim()
      if (!name) throw new Error('请输入昵称')
      const db = read()
      db.nickname = name
      db.bio = String(bio ?? '').trim()
      write(db)
      return { account: account(db) }
    },

    async claimCoupon() {
      const db = read()
      if (db.coupon === 'new') {
        db.coupon = 'ready'
        write(db)
        return { account: account(db), claimed: true }
      }
      return { account: account(db), claimed: false }
    },

    async getSession({ city, eventId, day, guests = 1 }) {
      const db = read()
      // A malformed shared link falls back to the city this device already chose.
      const town = cities.includes(city) ? city : db.city
      const event = withCounts(town, db).find(e => e.id === eventId)
      if (!event) throw new Error('活动不存在')
      const slot = event.slots.find(s => s.day === Number(day)) || event.slots[0]
      const existing = db.orders.find(o => !o.cancelled && o.key === slotKey(town, event, slot))
      const party = existing ? existing.guests : guests
      return {
        city: town, event, slot, existing, guests: party, coupon: db.coupon,
        bill: existing || quote(event, party, db.coupon)
      }
    },

    async listOrders() {
      return { orders: read().orders }
    },

    async createOrder({ city, eventId, day, guests }) {
      const db = read()
      const event = withCounts(city, db).find(e => e.id === eventId)
      const slot = event && event.slots.find(s => s.day === Number(day))
      const order = reserve(db, city, event, slot, guests, now())
      db.inventory[order.key] = (db.inventory[order.key] || 0) + order.guests
      note(db, '预约成功', order)
      write(db)
      return { order, orders: db.orders, messages: db.messages, account: account(db) }
    },

    async cancelOrder(id) {
      const db = read()
      const order = db.orders.find(o => o.id === id)
      if (!order) throw new Error('订单不存在')
      const changed = cancel(db, order)
      if (!changed) return { order, changed, orders: db.orders, messages: db.messages, account: account(db) }
      db.inventory[order.key] = Math.max(0, (db.inventory[order.key] || 0) - order.guests)
      note(db, '预约已取消', order)
      write(db)
      return { order, changed, orders: db.orders, messages: db.messages, account: account(db) }
    },

    async listMessages() {
      return { messages: read().messages }
    },

    async readMessage(id) {
      const db = read()
      const message = db.messages.find(m => m.id === id)
      if (message && !message.read) {
        message.read = true
        write(db)
      }
      return { messages: db.messages, orderId: message ? message.orderId : '' }
    },

    async getTablemates(orderId) {
      const db = read()
      const order = db.orders.find(o => o.id === orderId)
      if (!order) throw new Error('订单不存在')
      return { order, mates: tablemates(order), size: tableSize }
    },

    async submitVerification({ name, idNumber }) {
      if (!checkRealName(name)) throw new Error('请输入真实姓名')
      if (!checkIdNumber(idNumber)) throw new Error('证件号码不正确')
      const db = read()
      db.realName = String(name).trim()
      db.idTail = idTail(idNumber)
      db.verified = true
      write(db)
      return { account: account(db) }
    },

    async clearVerification() {
      const db = read()
      db.verified = false
      db.realName = ''
      db.idTail = ''
      write(db)
      return { account: account(db) }
    },

    async registerCommunity(city) {
      const db = read()
      if (!db.communities.includes(city)) db.communities.push(city)
      write(db)
      return { account: account(db) }
    },

    async unregisterCommunity(city) {
      const db = read()
      db.communities = db.communities.filter(c => c !== city)
      write(db)
      return { account: account(db) }
    },

    async reset() {
      storage.clear()
      return { account: account(read()) }
    }
  }
}

export const localAdapter = createLocalAdapter()
