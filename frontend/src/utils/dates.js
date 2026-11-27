const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = n => String(n).padStart(2, '0')

// The demo data is dated around this day, so deadlines count down from here.
export const DEMO_TODAY = new Date(2025, 5, 6)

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
  return Math.round((parseDue(text) - DEMO_TODAY) / 86400000)
}

export const demoTodayIso = () => toIso(`${pad(DEMO_TODAY.getDate())} ${MONTHS[DEMO_TODAY.getMonth()]} ${DEMO_TODAY.getFullYear()}`)
export const demoTodayLabel = () => fromIso(demoTodayIso())
