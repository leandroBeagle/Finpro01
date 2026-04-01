const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toB64 = (bytes) => {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

const fromB64 = (b64) => {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

const deriveKey = async (password, salt) => {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 150000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export const encryptJson = async (payload, password) => {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const plaintext = encoder.encode(JSON.stringify(payload))
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext))
  return JSON.stringify({
    v: 1,
    s: toB64(salt),
    i: toB64(iv),
    c: toB64(ciphertext),
  })
}

export const decryptJson = async (encryptedPayload, password) => {
  const parsed = typeof encryptedPayload === 'string' ? JSON.parse(encryptedPayload) : encryptedPayload
  if (!parsed || parsed.v !== 1 || !parsed.s || !parsed.i || !parsed.c) throw new Error('Invalid encrypted payload')
  const salt = fromB64(parsed.s)
  const iv = fromB64(parsed.i)
  const ciphertext = fromB64(parsed.c)
  const key = await deriveKey(password, salt)
  const plaintextBytes = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext))
  const plaintext = decoder.decode(plaintextBytes)
  return JSON.parse(plaintext)
}

