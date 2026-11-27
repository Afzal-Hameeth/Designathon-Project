import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openCircularSocket } from '../src/api/ws'
import { session } from '../src/api/session'

describe('openCircularSocket', () => {
  let FakeSocket

  beforeEach(() => {
    FakeSocket = vi.fn(function (url, protocols) { this.url = url; this.protocols = protocols })
    vi.stubGlobal('WebSocket', FakeSocket)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    session.clear()
  })

  it('sends the token as a subprotocol, never in the URL', () => {
    session.save('secret-token', false)
    const socket = openCircularSocket(7)
    expect(socket.url).toBe('ws://api.test/ws/circulars/7')
    expect(socket.url).not.toContain('secret-token')
    expect(socket.protocols).toEqual(['aegis.bearer', 'secret-token'])
  })

  it('opens without credentials when signed out', () => {
    expect(openCircularSocket(7).protocols).toEqual([])
  })
})
