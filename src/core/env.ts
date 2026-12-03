/** Lee una variable de entorno de Vite (VITE_*) sin romper fuera del navegador. */
export function readEnv(name: string): string | undefined {
  const env = import.meta.env as Record<string, string | undefined> | undefined
  const value = env?.[name]
  return value && value.length > 0 ? value : undefined
}

export const SUPABASE_URL = readEnv('VITE_SUPABASE_URL')
export const SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY')

/** true cuando hay claves de Supabase: la app funciona entre celulares distintos. Si no, solo entre pestañas del mismo navegador. */
export const NETWORK_ENABLED = !!SUPABASE_URL && !!SUPABASE_ANON_KEY
