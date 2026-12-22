import { agendar, cancelar, chavePublica, esquecer, type ArmazemDoAviso } from '../src/aviso.ts'
import type { AmbienteDoTimer } from '../src/timer.ts'
import { deBase64url, paraBase64url, type InscricaoDePush } from '../src/webpush.ts'
import { TOKEN } from './simulados.ts'

/** Armazém em memória com alarme, como o do Durable Object. */
export function armazemDoAviso() {
  const dados = new Map<string, unknown>()
  const estado = { alarme: null as number | null, dados }
  const armazem: ArmazemDoAviso = {
    async get<T>(k: string) {
      return structuredClone(dados.get(k)) as T | undefined
    },
    async put<T>(k: string, v: T) {
      dados.set(k, structuredClone(v))
    },
    async delete(k: string) {
      return dados.delete(k)
    },
    async setAlarm(t: number) {
      estado.alarme = t
    },
    async deleteAlarm() {
      estado.alarme = null
    },
  }
  return { armazem, estado }
}

/** Uma inscrição de push de mentira, com chaves de verdade (para poder decifrar o que o servidor manda). */
export async function inscricaoDeTeste(endpoint = 'https://web.push.apple.com/QGuQyavXutnMa-teste') {
  const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const p256dh = paraBase64url(new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)))
  const auth = paraBase64url(crypto.getRandomValues(new Uint8Array(16)))
  const inscricao: InscricaoDePush = { endpoint, keys: { p256dh, auth } }
  return { inscricao, privada: par.privateKey }
}

async function hkdf(sal: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: string | Uint8Array<ArrayBuffer>, bytes: number) {
  const chave = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  const i = typeof info === 'string' ? new TextEncoder().encode(info) : info
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info: i }, chave, bytes * 8))
}

/** O lado do navegador (RFC 8291): decifra um corpo `aes128gcm` com a chave privada da inscrição. */
export async function decifrar(corpo: Uint8Array, privada: CryptoKey, keys: InscricaoDePush['keys']): Promise<string> {
  const sal = corpo.slice(0, 16)
  const tamanhoDaChave = corpo[20]!
  const asPublica = corpo.slice(21, 21 + tamanhoDaChave)
  const cifrado = corpo.slice(21 + tamanhoDaChave)
  const uaPublica = deBase64url(keys.p256dh)
  const chaveDoServidor = await crypto.subtle.importKey('raw', asPublica, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveDoServidor }, privada, 256))
  const info = new Uint8Array([...new TextEncoder().encode('WebPush: info\0'), ...uaPublica, ...asPublica])
  const ikm = await hkdf(deBase64url(keys.auth), ecdh, info, 32)
  const cek = await hkdf(sal, ikm, 'Content-Encoding: aes128gcm\0', 16)
  const nonce = await hkdf(sal, ikm, 'Content-Encoding: nonce\0', 12)
  const chave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt'])
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, chave, cifrado))
  if (claro.at(-1) !== 2) throw new Error('falta o delimitador do último registro')
  return new TextDecoder().decode(claro.slice(0, -1))
}

/** Ambiente da rota com o Durable Object em memória (a mesma lógica de src/aviso.ts). */
export function ambienteDoTimer(extras: Partial<AmbienteDoTimer> = {}) {
  const { armazem, estado } = armazemDoAviso()
  const nomes: string[] = []
  const env: AmbienteDoTimer = {
    COACH_TOKEN: TOKEN,
    TIMER: {
      idFromName: (nome) => {
        nomes.push(nome)
        return nome
      },
      get: () => ({
        chavePublica: () => chavePublica(armazem),
        agendar: (p) => agendar(armazem, p),
        cancelar: (p) => cancelar(armazem, p),
        esquecer: () => esquecer(armazem),
      }),
    },
    ...extras,
  }
  return { env, armazem, estado, nomes }
}
