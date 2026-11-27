import { API_BASE_URL } from '../config'

export class ApiError extends Error {
  constructor(status, message, body = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

const UNREACHABLE = 'The Aegis server could not be reached. Check that the backend is running.'

function buildUrl(path, params) {
  const url = new URL(API_BASE_URL + path, window.location.origin)
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
  })
  return url.toString()
}

// FastAPI sends `detail` as a string for HTTP errors and as a list of field errors for validation failures.
function messageFrom(body, status) {
  const detail = body?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) return detail.map(item => item.msg).join('; ')
  return `Request failed with status ${status}`
}

async function readBody(response) {
  const type = response.headers.get('content-type') || ''
  if (response.status === 204) return null
  if (type.includes('application/json')) return response.json()
  return response.text()
}

async function send(method, path, { params, json, form } = {}) {
  const init = { method, headers: {} }
  if (form) init.body = form
  else if (json !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(json)
  }

  let response
  try {
    response = await fetch(buildUrl(path, params), init)
  } catch {
    throw new ApiError(0, UNREACHABLE)
  }
  const body = await readBody(response)
  if (!response.ok) throw new ApiError(response.status, messageFrom(body, response.status), body)
  return { status: response.status, body }
}

function fileNameFrom(response, fallback) {
  const disposition = response.headers.get('content-disposition') || ''
  const marker = 'filename='
  const start = disposition.indexOf(marker)
  if (start < 0) return fallback
  return disposition.slice(start + marker.length).split(';')[0].split('"').join('').trim() || fallback
}

export const api = {
  get: (path, params) => send('GET', path, { params }).then(result => result.body),
  post: (path, json, params) => send('POST', path, { json, params }).then(result => result.body),
  patch: (path, json) => send('PATCH', path, { json }).then(result => result.body),
  del: (path, params) => send('DELETE', path, { params }).then(result => result.body),
  // Resolves with the HTTP status as well, because the upload endpoint answers 200 for duplicates and 202 for new work.
  upload: (path, form, params) => send('POST', path, { form, params }),
  async download(path, fallbackName) {
    let response
    try {
      response = await fetch(buildUrl(path))
    } catch {
      throw new ApiError(0, UNREACHABLE)
    }
    if (!response.ok) {
      const body = await readBody(response)
      throw new ApiError(response.status, messageFrom(body, response.status), body)
    }
    return { blob: await response.blob(), fileName: fileNameFrom(response, fallbackName) }
  },
}
