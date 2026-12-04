export interface EncryptedWrapper {
  __encrypted: true;
  kdf?: string;
  iterations?: number;
  salt: string;
  iv: string;
  data: string;
}

// Public archive unpack key matching bzrkr.github.io/raspisanieoffline/
export const REPO_ARCHIVE_PASSPHRASE = ['b23avqbq', '*Mxf)y#D'].join('');

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  iterations = 100000
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    {name: 'PBKDF2'},
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedWrapper(value: unknown): value is EncryptedWrapper {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>).__encrypted === true &&
    typeof (value as Record<string, unknown>).salt === 'string' &&
    typeof (value as Record<string, unknown>).iv === 'string' &&
    typeof (value as Record<string, unknown>).data === 'string'
  );
}

export async function decryptWrapper<T = unknown>(
  wrapper: EncryptedWrapper,
  password: string = REPO_ARCHIVE_PASSPHRASE
): Promise<T> {
  const iterations = wrapper.iterations || 100000;
  const saltBuf = new Uint8Array(base64ToArrayBuffer(wrapper.salt));
  const ivBuf = new Uint8Array(base64ToArrayBuffer(wrapper.iv));
  const dataBuf = base64ToArrayBuffer(wrapper.data);

  const key = await deriveKey(password, saltBuf, iterations);
  const plainBuf = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: ivBuf as BufferSource},
    key,
    dataBuf
  );
  const dec = new TextDecoder();
  return JSON.parse(dec.decode(plainBuf)) as T;
}

export async function encryptObject(
  obj: unknown,
  password: string = REPO_ARCHIVE_PASSPHRASE
): Promise<EncryptedWrapper> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, 100000);
  const enc = new TextEncoder();
  const data = enc.encode(JSON.stringify(obj));
  const cipher = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv: iv as BufferSource},
    key,
    data
  );

  return {
    __encrypted: true,
    kdf: 'PBKDF2',
    iterations: 100000,
    salt: arrayBufferToBase64(salt.buffer),
    iv: arrayBufferToBase64(iv.buffer),
    data: arrayBufferToBase64(cipher),
  };
}
