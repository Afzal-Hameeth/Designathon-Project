import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reportClientError, resetClientErrorReporting } from '../src/api/clientLog'

describe('reportClientError', () => {
  beforeEach(() => {
    resetClientErrorReporting()
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true }))
  })
  afterEach(() => vi.restoreAllMocks())

  it('posts the error to the client log endpoint', () => {
    reportClientError(new Error('boom'), { source: '/review' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('http://api.test/api/client-logs')
    expect(init.keepalive).toBe(true)
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({ level: 'error', message: 'boom', source: '/review' })
    expect(body.stack).toContain('boom')
  })

  it('sends each distinct error once', () => {
    reportClientError('same')
    reportClientError('same')
    reportClientError('same', { level: 'warning' })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('stops after twenty reports per page', () => {
    for (let n = 0; n < 30; n += 1) reportClientError(`error ${n}`)
    expect(fetch).toHaveBeenCalledTimes(20)
  })

  it('truncates long messages', () => {
    reportClientError('x'.repeat(5000))
    expect(JSON.parse(fetch.mock.calls[0][1].body).message).toHaveLength(2000)
  })

  it('never throws when the network fails', () => {
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('offline')))
    expect(() => reportClientError('quiet')).not.toThrow()
  })
})
