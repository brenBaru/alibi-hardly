/**
 * Cifrado del kit privado. Cada invitado genera un par de claves; manda la pública al entrar
 * y solo él puede abrir lo que el anfitrión le cifra (RSA-OAEP + AES-GCM, con WebCrypto del navegador).
 * WebCrypto solo existe en páginas seguras (https o localhost). Si no está, se manda sin cifrar
 * (pasa al probar por wifi con http://192.168…; en el sitio publicado con https siempre se cifra).
 */

export interface KeyPairJwk {
  publicJwk: JsonWebKey
  privateJwk: JsonWebKey
}

export interface Envelope {
  k: string // clave AES cifrada con la pública del invitado
  iv: string
  d: string // datos cifrados
}

const subtle = (): SubtleCrypto | undefined => globalThis.crypto?.subtle

export const cryptoAvailable = (): boolean => !!subtle()

const b64 = (buf: ArrayBuffer): string => {
  let s = ''
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const unb64 = (s: string): ArrayBuffer => {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

const RSA = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' } as const

export async function generateKeyPair(): Promise<KeyPairJwk | null> {
  const s = subtle()
  if (!s) return null
  const pair = await s.generateKey(RSA, true, ['encrypt', 'decrypt'])
  return { publicJwk: await s.exportKey('jwk', pair.publicKey), privateJwk: await s.exportKey('jwk', pair.privateKey) }
}

export async function encryptFor(publicJwk: JsonWebKey, plaintext: string): Promise<Envelope> {
  const s = subtle()
  if (!s) throw new Error('Sin WebCrypto')
  const pub = await s.importKey('jwk', publicJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt'])
  const aes = await s.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const data = await s.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(plaintext))
  const wrapped = await s.encrypt({ name: 'RSA-OAEP' }, pub, await s.exportKey('raw', aes))
  return { k: b64(wrapped), iv: b64(iv.buffer), d: b64(data) }
}

export async function decryptWith(privateJwk: JsonWebKey, env: Envelope): Promise<string> {
  const s = subtle()
  if (!s) throw new Error('Sin WebCrypto')
  const priv = await s.importKey('jwk', privateJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt'])
  const raw = await s.decrypt({ name: 'RSA-OAEP' }, priv, unb64(env.k))
  const aes = await s.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt'])
  const plain = await s.decrypt({ name: 'AES-GCM', iv: new Uint8Array(unb64(env.iv)) }, aes, unb64(env.d))
  return new TextDecoder().decode(plain)
}
