// Local-only real-name check. Nothing here talks to WeChat or a server: the
// 18-digit resident ID is validated against its GB 11643 check digit and only
// the last four digits are ever kept.
const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const checkDigits = '10X98765432'

export function checkRealName(name) {
  const value = String(name ?? '').trim()
  return value.length >= 2 && value.length <= 20 && /^[\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z·.\s]*$/.test(value)
}

export function checkIdNumber(id) {
  const value = String(id ?? '').trim()
  if (!/^\d{17}[\dX]$/.test(value.toUpperCase())) return false
  const year = Number(value.slice(6, 10))
  const month = Number(value.slice(10, 12))
  const day = Number(value.slice(12, 14))
  const born = new Date(year, month - 1, day)
  if (born.getFullYear() !== year || born.getMonth() !== month - 1 || born.getDate() !== day) return false
  if (year < 1900 || born > new Date()) return false
  let sum = 0
  for (let i = 0; i < 17; i++) sum += Number(value[i]) * weights[i]
  return checkDigits[sum % 11] === value[17].toUpperCase()
}

// What gets stored for display: the name plus the tail of the number.
export function idTail(id) {
  return String(id ?? '').trim().slice(-4).toUpperCase()
}
