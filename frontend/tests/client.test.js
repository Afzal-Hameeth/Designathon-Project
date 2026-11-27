import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../src/api/client'
import { session } from '../src/api/session'

function respond(status, body, headers = { 'content-type': 'application/json' }) {
  return Promise.resolve(new Response(body === null ? null : JSON.stringify(body), { status, headers }))
}

describe('api client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    session.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    session.onUnauthorized(null)
  })

  it('sends the bearer token and builds the URL from the API base', async () => {
    session.save('token-123', false)
    fetch.mockReturnValue(respond(200, [{ id: 1 }]))
    await expect(api.get('/api/circulars', { limit: 5, empty: '' })).resolves.toEqual([{ id: 1 }])
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('http://api.test/api/circulars?limit=5')
    expect(init.headers.Authorization).toBe('Bearer token-123')
  })

  it('sends no Authorization header when signed out', async () => {
    fetch.mockReturnValue(respond(200, {}))
    await api.get('/api/health')
    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('ends the session when the server rejects the token', async () => {
    const rejected = vi.fn()
    session.onUnauthorized(rejected)
    session.save('expired', false)
    fetch.mockReturnValue(respond(401, { detail: 'Sign in to continue.' }))
    await expect(api.get('/api/auth/me')).rejects.toMatchObject({ status: 401, message: 'Sign in to continue.' })
    expect(rejected).toHaveBeenCalledOnce()
  })

  it('does not treat a failed sign-in as an ended session', async () => {
    const rejected = vi.fn()
    session.onUnauthorized(rejected)
    fetch.mockReturnValue(respond(401, { detail: 'Incorrect email or password.' }))
    await expect(api.post('/api/auth/login', {})).rejects.toBeInstanceOf(ApiError)
    expect(rejected).not.toHaveBeenCalled()
  })

  it('joins validation messages from FastAPI', async () => {
    fetch.mockReturnValue(respond(422, { detail: [{ msg: 'field required' }, { msg: 'too long' }] }))
    await expect(api.post('/api/audit', {})).rejects.toThrow('field required; too long')
  })

  it('reports an unreachable server', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(api.get('/api/circulars')).rejects.toMatchObject({ status: 0 })
  })

  it('reads the served file name on downloads', async () => {
    fetch.mockReturnValue(Promise.resolve(new Response('{}', {
      status: 200, headers: { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="circular-1.json"' },
    })))
    const { fileName } = await api.download('/api/circulars/1/export', 'fallback.json')
    expect(fileName).toBe('circular-1.json')
  })
})
