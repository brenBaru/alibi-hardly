import { createClient } from '@supabase/supabase-js'
import { NETWORK_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from '../../core/env'
import type { GameTransport } from './GameTransport'
import { LocalTransport } from './LocalTransport'
import { SupabaseTransport } from './SupabaseTransport'
import type { RealtimeClientLike } from './SupabaseTransport'

let client: RealtimeClientLike | null = null

/** Con claves de Supabase usa la red (celulares distintos). Sin claves, usa pestañas del mismo navegador. */
export function createTransport(): GameTransport {
  if (!NETWORK_ENABLED || !SUPABASE_URL || !SUPABASE_ANON_KEY) return new LocalTransport()
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 10 } },
    }) as unknown as RealtimeClientLike
  }
  return new SupabaseTransport(client)
}
