import { io } from 'socket.io-client'
import { API_URL, token } from './api/klijent'

// Pravi WebSocket konekciju ka Engine-u, autentifikovanu JWT tokenom
export function napraviSocket() {
  return io(API_URL, {
    auth: { token: token.procitaj() },
    transports: ['websocket', 'polling'],
  })
}
