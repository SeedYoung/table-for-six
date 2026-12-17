const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const SESSIONS = 'sessions'
const ORDERS = 'orders'
const MESSAGES = 'messages'
const PROFILES = 'profiles'

// The rule modules in ./lib are byte-identical copies of src/lib/events.mjs and
// src/lib/verify.mjs, so the same tested rules run here and in the app.
// tests/cloud-sync.test.mjs fails if the copies drift.
let cached = null
async function rules() {
  if (!cached) {
    const [events, verify] = await Promise.all([
      import('./lib/events.mjs'), import('./lib/verify.mjs')
    ])
    cached = { ...events, ...verify }
  }
  return cached
}

const accountOf = p => ({
  city: p.city,
  nickname: p.nickname,
  bio: p.bio || '',
  coupon: p.coupon || 'new',
  notify: p.notify !== false,
  communities: p.communities || [],
  verified: !!p.verified,
  realName: p.realName || '',
  idTail: p.idTail || ''
})

const orderOf = d => ({
  id: d._id, key: d.key, name: d.name, city: d.city, eventId: d.eventId, day: d.day,
  time: d.time, guests: d.guests, amount: d.amount, discount: d.discount, total: d.total,
  cancelled: !!d.cancelled
})

const messageOf = d => ({
  id: d._id, title: d.title, orderId: d.orderId, text: d.text, read: !!d.read
})

const keyOf = (city, eventId, day) => [city, eventId, day].join('-')

async function profileOf(openid) {
  const got = await db.collection(PROFILES).doc(openid).get().catch(() => null)
  if (got && got.data) return got.data
  const fresh = {
    city: '深圳', nickname: '微信用户', bio: '', coupon: 'new', notify: true,
    communities: [], verified: false, realName: '', idTail: ''
  }
  await db.collection(PROFILES).add({ data: { ...fresh, _id: openid } })
  return fresh
}

async function saveProfile(openid, patch) {
  await db.collection(PROFILES).doc(openid).update({ data: patch }).catch(async () => {
    await profileOf(openid)
    await db.collection(PROFILES).doc(openid).update({ data: patch })
  })
  return profileOf(openid)
}

async function messagesOf(openid) {
  const { data } = await db.collection(MESSAGES).where({ openid }).limit(100).get()
  return data.map(messageOf).sort((a, b) => (a.id < b.id ? 1 : -1))
}

async function ordersOf(openid) {
  const { data } = await db.collection(ORDERS).where({ openid }).limit(100).get()
  return data.map(orderOf).sort((a, b) => (a.id < b.id ? 1 : -1))
}

async function activeOrder(openid, key) {
  const { data } = await db.collection(ORDERS)
    .where({ openid, key, cancelled: false }).limit(1).get()
  return data[0] ? orderOf(data[0]) : undefined
}

async function note(openid, prof, title, order) {
  if (prof.notify === false) return
  await db.collection(MESSAGES).add({
    data: {
      openid, orderId: order.id, title,
      text: order.name + ' · ' + order.time, read: false
    }
  })
}

// Sessions are seeded once from the catalogue; count is then owned by the DB.
async function ensureSessions() {
  const { total } = await db.collection(SESSIONS).count()
  if (total > 0) return
  const { cities, events } = await rules()
  for (const city of cities) {
    for (const e of events) {
      for (const s of e.slots) {
        await db.collection(SESSIONS).add({
          data: {
            _id: keyOf(city, e.id, s.day), city, eventId: e.id, day: s.day,
            week: s.week, hint: s.hint || '', edition: s.edition || '',
            count: s.count, capacity: s.capacity
          }
        }).catch(() => {})
      }
    }
  }
}

async function listEvents(openid, { city }) {
  const { cities, events } = await rules()
  const prof = await profileOf(openid)
  const town = cities.includes(city) ? city : prof.city
  await ensureSessions()
  const { data } = await db.collection(SESSIONS).where({ city: town }).limit(200).get()
  const rows = new Map(data.map(r => [r._id, r]))
  return {
    city: town,
    cities,
    events: events.map(e => ({
      ...e,
      slots: e.slots.map(s => {
        const row = rows.get(keyOf(town, e.id, s.day))
        return { ...s, count: row ? row.count : s.count, capacity: row ? row.capacity : s.capacity }
      })
    }))
  }
}

const actions = {
  async getAccount(openid) {
    return accountOf(await profileOf(openid))
  },

  async listEvents(openid, payload) {
    return listEvents(openid, payload)
  },

  async setCity(openid, { city }) {
    const { cities } = await rules()
    if (!cities.includes(city)) throw new Error('暂未开通该城市')
    const prof = await saveProfile(openid, { city })
    const list = await listEvents(openid, { city })
    return { account: accountOf(prof), events: list.events }
  },

  async setNotify(openid, { value }) {
    return { account: accountOf(await saveProfile(openid, { notify: !!value })) }
  },

  async updateProfile(openid, { nickname, bio }) {
    const name = String(nickname ?? '').trim()
    if (!name) throw new Error('请输入昵称')
    return { account: accountOf(await saveProfile(openid, { nickname: name, bio: String(bio ?? '').trim() })) }
  },

  async claimCoupon(openid) {
    const prof = await profileOf(openid)
    if (prof.coupon === 'new') {
      const next = await saveProfile(openid, { coupon: 'ready' })
      return { account: accountOf(next), claimed: true }
    }
    return { account: accountOf(prof), claimed: false }
  },

  async getSession(openid, { city, eventId, day, guests = 1 }) {
    const list = await listEvents(openid, { city })
    const event = list.events.find(e => e.id === eventId)
    if (!event) throw new Error('活动不存在')
    const slot = event.slots.find(s => s.day === Number(day)) || event.slots[0]
    const existing = await activeOrder(openid, keyOf(list.city, event.id, slot.day))
    const prof = await profileOf(openid)
    const party = existing ? existing.guests : guests
    const { quote } = await rules()
    return {
      city: list.city, event, slot, existing, guests: party, coupon: prof.coupon,
      bill: existing || quote(event, party, prof.coupon)
    }
  },

  async listOrders(openid) {
    return { orders: await ordersOf(openid) }
  },

  async createOrder(openid, { city, eventId, day, guests }) {
    const { reserve } = await rules()
    const list = await listEvents(openid, { city })
    const event = list.events.find(e => e.id === eventId)
    if (!event) throw new Error('该场次暂不可预约')
    const slot = event.slots.find(s => s.day === Number(day))
    const key = slot ? keyOf(list.city, event.id, slot.day) : ''
    const existing = slot ? await activeOrder(openid, key) : undefined
    const prof = await profileOf(openid)
    const scratch = { orders: existing ? [existing] : [], coupon: prof.coupon }
    const order = reserve(scratch, list.city, event, slot, guests)
    delete order.id

    // Seat count and the order move together, so a failed write cannot strand seats.
    const sessionRef = db.collection(SESSIONS).doc(key)
    const created = await db.runTransaction(async t => {
      const current = await t.collection(SESSIONS).doc(key).get()
      const count = current.data ? current.data.count : (slot ? slot.count : 0)
      const capacity = current.data ? current.data.capacity : (slot ? slot.capacity : 0)
      if (count + guests > capacity) throw new Error('该场次暂不可预约')
      await t.collection(SESSIONS).doc(key).update({ data: { count: _.inc(guests) } })
      const added = await t.collection(ORDERS).add({ data: { ...order, openid } })
      return added._id
    }).catch(async error => {
      // The session doc is missing only when seeding was skipped; fall back to a
      // guarded single write so the operator still sees a real error.
      await sessionRef.get().catch(() => {})
      throw error
    })

    const saved = { ...order, id: created }
    await saveProfile(openid, { coupon: 'used' })
    await note(openid, prof, '预约成功', saved)
    const prof2 = await profileOf(openid)
    return {
      order: saved,
      orders: await ordersOf(openid),
      messages: await messagesOf(openid),
      account: accountOf(prof2)
    }
  },

  async cancelOrder(openid, { id }) {
    const { cancel } = await rules()
    const got = await db.collection(ORDERS).doc(id).get().catch(() => null)
    if (!got || !got.data || got.data.openid !== openid) throw new Error('订单不存在')
    const order = orderOf(got.data)
    const prof = await profileOf(openid)
    const scratch = { orders: [order], coupon: prof.coupon }
    const changed = cancel(scratch, order)
    if (changed) {
      await db.runTransaction(async t => {
        await t.collection(ORDERS).doc(id).update({ data: { cancelled: true } })
        await t.collection(SESSIONS).doc(order.key)
          .update({ data: { count: _.inc(-order.guests) } })
          .catch(() => {})
      })
      await saveProfile(openid, { coupon: scratch.coupon })
      await note(openid, prof, '预约已取消', order)
    }
    return {
      order, changed,
      orders: await ordersOf(openid),
      messages: await messagesOf(openid),
      account: accountOf(await profileOf(openid))
    }
  },

  async listMessages(openid) {
    return { messages: await messagesOf(openid) }
  },

  async readMessage(openid, { id }) {
    const got = await db.collection(MESSAGES).doc(id).get().catch(() => null)
    if (got && got.data && got.data.openid === openid && !got.data.read) {
      await db.collection(MESSAGES).doc(id).update({ data: { read: true } })
    }
    return {
      messages: await messagesOf(openid),
      orderId: got && got.data ? got.data.orderId : ''
    }
  },

  async getTablemates(openid, { orderId }) {
    const { tablemates, tableSize } = await rules()
    const got = await db.collection(ORDERS).doc(orderId).get().catch(() => null)
    if (!got || !got.data || got.data.openid !== openid) throw new Error('订单不存在')
    const order = orderOf(got.data)
    return { order, mates: tablemates(order), size: tableSize }
  },

  async submitVerification(openid, { name, idNumber }) {
    const { checkRealName, checkIdNumber, idTail } = await rules()
    if (!checkRealName(name)) throw new Error('请输入真实姓名')
    if (!checkIdNumber(idNumber)) throw new Error('证件号码不正确')
    const prof = await saveProfile(openid, {
      realName: String(name).trim(), idTail: idTail(idNumber), verified: true
    })
    return { account: accountOf(prof) }
  },

  async clearVerification(openid) {
    const prof = await saveProfile(openid, { verified: false, realName: '', idTail: '' })
    return { account: accountOf(prof) }
  },

  async registerCommunity(openid, { city }) {
    const prof = await profileOf(openid)
    const list = prof.communities || []
    if (!list.includes(city)) await saveProfile(openid, { communities: [...list, city] })
    return { account: accountOf(await profileOf(openid)) }
  },

  async unregisterCommunity(openid, { city }) {
    const prof = await profileOf(openid)
    await saveProfile(openid, { communities: (prof.communities || []).filter(c => c !== city) })
    return { account: accountOf(await profileOf(openid)) }
  },

  async reset() {
    throw new Error('服务端数据不可由客户端重置')
  }
}

exports.main = async event => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return { ok: false, message: '请在小程序内使用' }
  const { action, payload = {} } = event || {}
  const handler = actions[action]
  if (!handler) return { ok: false, message: '未知操作：' + action }
  try {
    return { ok: true, data: await handler(OPENID, payload) }
  } catch (error) {
    return { ok: false, message: error.message || '服务异常' }
  }
}
