const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = n => String(n).padStart(2, '0')

function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function parseDue(text) {
  const [day, month, year] = text.split(' ')
  return new Date(Number(year), MONTHS.indexOf(month), Number(day))
}

export function toIso(text) {
  const date = parseDue(text)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromIso(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return `${pad(day)} ${MONTHS[month - 1]} ${year}`
}

export function daysUntil(text) {
  return Math.round((parseDue(text) - startOfToday()) / 86400000)
}

export function todayIso() {
  const today = startOfToday()
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
}

export const todayLabel = () => fromIso(todayIso())
