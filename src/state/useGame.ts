import { NETWORK_ENABLED } from '../core/env'
import { createGameStore } from './gameStore'
import { createTransport } from './transport/createTransport'

/**
 * Con red (Supabase) el estado se guarda en el navegador (localStorage).
 * Sin red se guarda por pestaña (sessionStorage), para poder probar varios jugadores abriendo pestañas.
 */
export const useGame = createGameStore({
  createTransport,
  storage: NETWORK_ENABLED ? window.localStorage : window.sessionStorage,
})
