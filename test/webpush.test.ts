import { describe, expect, it } from 'vitest'
import { cifrar, deBase64url, gerarChavesVapid, jwtVapid, paraBase64url, pedidoDePush } from '../src/webpush.ts'
import { decifrar, inscricaoDeTeste } from './timer-simulados.ts'

/** Vetor de teste do RFC 8291, seção 5 e Apêndice A (https://www.rfc-editor.org/rfc/rfc8291). */
const RFC = {
  texto: 'When I grow up, I want to be a watermelon',
  asPublica: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  asPrivada: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  uaPublica: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  sal: 'DGv6ra1nlYgDCS1FRnbzlw',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  resultado:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml' +
    'mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT' +
    'pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
}

describe('base64url', () => {
  it('ida e volta, sem "=" no fim', () => {
    const bytes = Uint8Array.of(0, 250, 251, 252, 253, 254, 255)
    expect(paraBase64url(bytes)).toBe('APr7_P3-_w')
    expect([...deBase64url('APr7_P3-_w')]).toEqual([...bytes])
  })
  it('recusa texto que não é base64url', () => {
    expect(() => deBase64url('não é')).toThrow()
  })
})

describe('cifra aes128gcm (RFC 8291)', () => {
  it('confere com o vetor de teste do RFC 8291, byte a byte', async () => {
    const corpo = await cifrar(
      new TextEncoder().encode(RFC.texto),
      { p256dh: RFC.uaPublica, auth: RFC.auth },
      { publicaEfemera: deBase64url(RFC.asPublica), privadaEfemera: deBase64url(RFC.asPrivada), sal: deBase64url(RFC.sal) },
    )
    // 86 de cabeçalho + 41 do texto + 1 delimitador + 16 da etiqueta do AES-GCM (o "Content-Length: 145" do RFC é um erro de digitação; o base64 tem 144 bytes)
    expect(corpo.length).toBe(144)
    expect(paraBase64url(corpo)).toBe(RFC.resultado)
  })

  it('cada envio usa chave e sal novos, e só o navegador inscrito consegue ler', async () => {
    const { inscricao, privada } = await inscricaoDeTeste()
    const msg = new TextEncoder().encode('{"oi":1}')
    const a = await cifrar(msg, inscricao.keys)
    const b = await cifrar(msg, inscricao.keys)
    expect(paraBase64url(a)).not.toBe(paraBase64url(b))
    expect(await decifrar(a, privada, inscricao.keys)).toBe('{"oi":1}')
  })

  it('recusa chaves da inscrição com tamanho errado', async () => {
    const { inscricao } = await inscricaoDeTeste()
    const msg = new Uint8Array(1)
    await expect(cifrar(msg, { ...inscricao.keys, auth: 'AAAA' })).rejects.toThrow('auth')
    await expect(cifrar(msg, { ...inscricao.keys, p256dh: inscricao.keys.auth })).rejects.toThrow('p256dh')
  })
})

describe('VAPID (RFC 8292)', () => {
  it('gera um par P-256 com a chave pública de 65 bytes que o app usa', async () => {
    const chaves = await gerarChavesVapid()
    const publica = deBase64url(chaves.publica)
    expect(publica.length).toBe(65)
    expect(publica[0]).toBe(4)
    expect(chaves.privada.d).toBeTruthy()
  })

  it('JWT ES256 assinado, com aud = origem do push, exp em 1 hora e contato', async () => {
    const chaves = await gerarChavesVapid()
    const agora = Date.UTC(2026, 11, 21, 15, 0)
    const jwt = await jwtVapid('https://web.push.apple.com/QGuQyavXutnMa', chaves, agora, 'https://jlpontes.github.io/gymapp/')
    const [cab, corpo, assinatura] = jwt.split('.') as [string, string, string]
    expect(JSON.parse(new TextDecoder().decode(deBase64url(cab)))).toEqual({ typ: 'JWT', alg: 'ES256' })
    expect(JSON.parse(new TextDecoder().decode(deBase64url(corpo)))).toEqual({
      aud: 'https://web.push.apple.com',
      exp: agora / 1000 + 3600,
      sub: 'https://jlpontes.github.io/gymapp/',
    })
    const publica = await crypto.subtle.importKey('raw', deBase64url(chaves.publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    const valida = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publica,
      deBase64url(assinatura),
      new TextEncoder().encode(`${cab}.${corpo}`),
    )
    expect(valida).toBe(true)
  })
})

describe('pedido para o serviço de push', () => {
  it('POST cifrado com Authorization vapid, TTL e Urgency', async () => {
    const chaves = await gerarChavesVapid()
    const { inscricao, privada } = await inscricaoDeTeste()
    const { url, init } = await pedidoDePush(inscricao, { a: 1 }, chaves, Date.now(), {
      ttl: 60,
      urgencia: 'high',
      contato: 'https://jlpontes.github.io/gymapp/',
    })
    expect(url).toBe(inscricao.endpoint)
    expect(init.method).toBe('POST')
    const h = init.headers as Record<string, string>
    expect(h.Authorization).toMatch(new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${chaves.publica}$`))
    expect(h['Content-Encoding']).toBe('aes128gcm')
    expect(h.TTL).toBe('60')
    expect(h.Urgency).toBe('high')
    expect(await decifrar(init.body as Uint8Array, privada, inscricao.keys)).toBe('{"a":1}')
  })
})
