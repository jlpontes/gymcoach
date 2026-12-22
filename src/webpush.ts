/**
 * Envio de Web Push só com WebCrypto (sem dependência): chaves VAPID, assinatura do servidor
 * (JWT ES256, RFC 8292) e cifra do conteúdo `aes128gcm` (RFC 8291 + RFC 8188).
 * Não importa nada da Cloudflare: roda igual no Node (testes) e no Worker.
 */

type Bytes = Uint8Array<ArrayBuffer>

const texto = new TextEncoder()

export function paraBase64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Lança `Error` se o texto não for base64url válido. */
export function deBase64url(b64: string): Bytes {
  if (!/^[A-Za-z0-9_-]*={0,2}$/.test(b64)) throw new Error('base64url inválido')
  const normal = b64.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(normal + '='.repeat((4 - (normal.length % 4)) % 4))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function juntar(...partes: Uint8Array[]): Bytes {
  const total = new Uint8Array(partes.reduce((n, p) => n + p.length, 0))
  let pos = 0
  for (const p of partes) {
    total.set(p, pos)
    pos += p.length
  }
  return total
}

/** Chaves do servidor (VAPID): a pública vai para o app; a privada nunca sai do Durable Object. */
export interface ChavesVapid {
  /** Ponto P-256 não comprimido (65 bytes), em base64url: é o `applicationServerKey` do app */
  publica: string
  privada: JsonWebKey
}

export async function gerarChavesVapid(): Promise<ChavesVapid> {
  const par = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const publica = new Uint8Array((await crypto.subtle.exportKey('raw', par.publicKey)) as ArrayBuffer)
  const privada = (await crypto.subtle.exportKey('jwk', par.privateKey)) as JsonWebKey
  return { publica: paraBase64url(publica), privada }
}

/**
 * JWT da VAPID (RFC 8292): diz ao serviço de push (Apple, Google, Mozilla) quem está mandando.
 * `aud` é a origem do endereço de push; vale por 1 hora.
 */
export async function jwtVapid(endpoint: string, chaves: ChavesVapid, agora: number, contato: string): Promise<string> {
  const cabecalho = paraBase64url(texto.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const corpo = paraBase64url(
    texto.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(agora / 1000) + 3600, sub: contato })),
  )
  const chave = await crypto.subtle.importKey('jwk', chaves.privada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  // O WebCrypto já devolve a assinatura no formato do JWT (r‖s, 64 bytes)
  const assinatura = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, texto.encode(`${cabecalho}.${corpo}`))
  return `${cabecalho}.${corpo}.${paraBase64url(new Uint8Array(assinatura))}`
}

/** As duas chaves que o navegador entrega em `PushSubscription.toJSON().keys`. */
export interface ChavesDaInscricao {
  p256dh: string
  auth: string
}

/** Só para o teste com o vetor do RFC 8291: fixa a chave efêmera e o sal. */
export interface FixosDoTeste {
  publicaEfemera: Uint8Array
  privadaEfemera: Uint8Array
  sal: Uint8Array
}

const TAMANHO_DO_REGISTRO = 4096

async function hkdf(sal: Bytes, ikm: Bytes, info: Bytes, bytes: number): Promise<Bytes> {
  const chave = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, chave, bytes * 8))
}

async function parEfemero(fixos?: FixosDoTeste): Promise<{ publica: Bytes; privada: CryptoKey }> {
  if (!fixos) {
    const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
    return { publica: new Uint8Array((await crypto.subtle.exportKey('raw', par.publicKey)) as ArrayBuffer), privada: par.privateKey }
  }
  const p = fixos.publicaEfemera
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    x: paraBase64url(p.slice(1, 33)),
    y: paraBase64url(p.slice(33, 65)),
    d: paraBase64url(fixos.privadaEfemera),
  }
  const privada = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
  return { publica: juntar(p), privada }
}

/**
 * Cifra a mensagem para um navegador (RFC 8291, `Content-Encoding: aes128gcm`, um registro só).
 * Só o iPhone inscrito consegue ler: o serviço de push da Apple vê bytes cifrados.
 */
export async function cifrar(mensagem: Uint8Array, inscricao: ChavesDaInscricao, fixos?: FixosDoTeste): Promise<Bytes> {
  const uaPublica = deBase64url(inscricao.p256dh)
  const auth = deBase64url(inscricao.auth)
  if (uaPublica.length !== 65 || uaPublica[0] !== 4) throw new Error('chave p256dh inválida')
  if (auth.length !== 16) throw new Error('segredo auth inválido')
  if (mensagem.length > TAMANHO_DO_REGISTRO - 17) throw new Error('mensagem grande demais')

  const efemera = await parEfemero(fixos)
  const sal = fixos ? juntar(fixos.sal) : crypto.getRandomValues(new Uint8Array(16))
  const chaveDoNavegador = await crypto.subtle.importKey('raw', uaPublica, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  // `public` é o nome do padrão WebCrypto (os tipos da Cloudflare o chamam de `$public`, mas o runtime lê `public`)
  const ecdh = { name: 'ECDH', public: chaveDoNavegador } as unknown as Parameters<SubtleCrypto['deriveBits']>[0]
  const segredoEcdh = new Uint8Array(await crypto.subtle.deriveBits(ecdh, efemera.privada, 256))

  const keyInfo = juntar(texto.encode('WebPush: info\0'), uaPublica, efemera.publica)
  const ikm = await hkdf(auth, segredoEcdh, keyInfo, 32)
  const cek = await hkdf(sal, ikm, texto.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(sal, ikm, texto.encode('Content-Encoding: nonce\0'), 12)

  const chaveAes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  // 0x02 = último (e único) registro, sem enchimento
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, chaveAes, juntar(mensagem, Uint8Array.of(2))),
  )

  const rs = new Uint8Array(4)
  new DataView(rs.buffer).setUint32(0, TAMANHO_DO_REGISTRO)
  return juntar(sal, rs, Uint8Array.of(efemera.publica.length), efemera.publica, cifrado)
}

/** A inscrição como o navegador entrega em `PushSubscription.toJSON()`. */
export interface InscricaoDePush {
  endpoint: string
  keys: ChavesDaInscricao
}

export interface OpcoesDoEnvio {
  /** Segundos que o serviço de push guarda a mensagem se o iPhone estiver sem rede */
  ttl: number
  urgencia: 'very-low' | 'low' | 'normal' | 'high'
  /** `sub` do JWT: endereço de contato do remetente (https: ou mailto:) */
  contato: string
}

/** Monta o pedido HTTP para o serviço de push (quem envia é o chamador, com o `fetch` que tiver). */
export async function pedidoDePush(
  inscricao: InscricaoDePush,
  mensagem: unknown,
  chaves: ChavesVapid,
  agora: number,
  opcoes: OpcoesDoEnvio,
): Promise<{ url: string; init: RequestInit }> {
  const corpo = await cifrar(texto.encode(JSON.stringify(mensagem)), inscricao.keys)
  const jwt = await jwtVapid(inscricao.endpoint, chaves, agora, opcoes.contato)
  return {
    url: inscricao.endpoint,
    init: {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${chaves.publica}`,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(opcoes.ttl),
        Urgency: opcoes.urgencia,
      },
      body: corpo,
    },
  }
}
