import { API_BASE_URL } from '../config'
import { endpoints } from './endpoints'

const SOCKET_PROTOCOLS = { 'http:': 'ws:', 'https:': 'wss:' }

export function circularSocketUrl(circularId) {
  const url = new URL(API_BASE_URL + endpoints.circularSocket(circularId), window.location.origin)
  url.protocol = SOCKET_PROTOCOLS[url.protocol] || url.protocol
  return url.toString()
}
