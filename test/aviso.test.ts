import { describe, expect, it, vi } from 'vitest'
import { agendar, cancelar, chavePublica, disparar, ENDERECO_DO_APP, esquecer, MENSAGEM_DO_AVISO, TTL_DO_AVISO } from '../src/aviso.ts'
import { deBase64url } from '../src/webpush.ts'
import { armazemDoAviso, decifrar, inscricaoDeTeste } from './timer-simulados.ts'

const FIM = Date.UTC(2026, 11, 21, 15, 2, 30)

/** `fetch` falso: guarda o pedido e responde com o status dado. Nada vai para a rede. */
function servicoDePush(...status: number[]) {
  const pedidos: { url: string; init: RequestInit }[] = []
  const enviar = async (url: string, init: RequestInit) => {
    pedidos.push({ url, init })
    const s = status[Math.min(pedidos.length - 1, status.length - 1)] ?? 201
    return new Response(s === 400 ? JSON.stringify({ reason: 'BadJwtToken' }) : null, { status: s })
  }
  return { enviar, pedidos }
}

async function preparado() {
  const { armazem, estado } = armazemDoAviso()
  const { inscricao, privada } = await inscricaoDeTeste()
  await agendar(armazem, { inscricao, fimEm: FIM })
  return { armazem, estado, inscricao, privada }
}

describe('chaves VAPID', () => {
  it('cria na primeira vez e devolve sempre a mesma', async () => {
    const { armazem, estado } = armazemDoAviso()
    const a = await chavePublica(armazem)
    expect(deBase64url(a).length).toBe(65)
    expect(await chavePublica(armazem)).toBe(a)
    expect(estado.dados.has('vapid')).toBe(true)
  })
})

describe('agendar, reagendar e cancelar', () => {
  it('agendar guarda só a inscrição e o fim do descanso, e marca o alarme', async () => {
    const { armazem, estado } = armazemDoAviso()
    const { inscricao } = await inscricaoDeTeste()
    const extra = { ...inscricao, expirationTime: null, rotulo: 'Supino' } as typeof inscricao
    expect(await agendar(armazem, { inscricao: extra, fimEm: FIM })).toEqual({ estado: 'agendado', fimEm: FIM })
    expect(estado.alarme).toBe(FIM)
    expect([...estado.dados.keys()].sort()).toEqual(['fimEm', 'inscricao'])
    expect(estado.dados.get('inscricao')).toEqual({ endpoint: inscricao.endpoint, keys: inscricao.keys })
  })

  it('reagendar (−15/+15) substitui o alarme anterior', async () => {
    const { armazem, estado, inscricao } = await preparado()
    await agendar(armazem, { inscricao, fimEm: FIM + 15_000 })
    expect(estado.alarme).toBe(FIM + 15_000)
    expect(estado.dados.get('fimEm')).toBe(FIM + 15_000)
  })

  it('cancelar apaga o alarme e o fim; repetir não faz mal', async () => {
    const { armazem, estado } = await preparado()
    expect(await cancelar(armazem, {})).toEqual({ estado: 'cancelado' })
    expect(estado.alarme).toBeNull()
    expect(estado.dados.has('fimEm')).toBe(false)
    expect(estado.dados.has('inscricao')).toBe(true)
    expect(await cancelar(armazem, {})).toEqual({ estado: 'cancelado' })
  })

  it('cancelar com fimEm de outro descanso (um "Pular" atrasado) não apaga o descanso novo', async () => {
    const { armazem, estado } = await preparado()
    expect(await cancelar(armazem, { fimEm: FIM - 90_000 })).toEqual({ estado: 'ignorado' })
    expect(estado.alarme).toBe(FIM)
    expect(await cancelar(armazem, { fimEm: FIM })).toEqual({ estado: 'cancelado' })
    expect(estado.alarme).toBeNull()
  })

  it('pedido com seq mais velho que o último atendido é ignorado', async () => {
    const { armazem, estado } = armazemDoAviso()
    const { inscricao } = await inscricaoDeTeste()
    await agendar(armazem, { inscricao, fimEm: FIM, seq: 20 })
    expect(await cancelar(armazem, { seq: 10 })).toEqual({ estado: 'ignorado' })
    expect(await agendar(armazem, { inscricao, fimEm: FIM - 5000, seq: 15 })).toEqual({ estado: 'ignorado' })
    expect(estado.alarme).toBe(FIM)
    expect(await cancelar(armazem, { seq: 30 })).toEqual({ estado: 'cancelado' })
    expect(estado.alarme).toBeNull()
  })

  it('esquecer (aviso desligado no app) apaga inscrição e alarme, e mantém as chaves do servidor', async () => {
    const { armazem, estado } = await preparado()
    const chave = await chavePublica(armazem)
    expect(await esquecer(armazem)).toEqual({ estado: 'apagado' })
    expect(estado.alarme).toBeNull()
    expect([...estado.dados.keys()]).toEqual(['vapid'])
    expect(await chavePublica(armazem)).toBe(chave)
  })
})

describe('alarm(): envio do push', () => {
  it('manda o aviso cifrado, com TTL curto e Urgency high, e só o texto fixo', async () => {
    const { armazem, estado, inscricao, privada } = await preparado()
    const { enviar, pedidos } = servicoDePush(201)
    expect(await disparar(armazem, enviar, FIM + 200)).toBe('enviado')
    expect(pedidos).toHaveLength(1)
    const { url, init } = pedidos[0]!
    expect(url).toBe(inscricao.endpoint)
    const h = init.headers as Record<string, string>
    expect(h.TTL).toBe(String(TTL_DO_AVISO))
    expect(h.TTL).toBe('60')
    expect(h.Urgency).toBe('high')
    expect(h['Content-Encoding']).toBe('aes128gcm')
    expect(h.Authorization).toContain(`k=${await chavePublica(armazem)}`)
    const mensagem = JSON.parse(await decifrar(init.body as Uint8Array, privada, inscricao.keys))
    expect(mensagem).toEqual(MENSAGEM_DO_AVISO)
    expect(mensagem).toEqual({
      web_push: 8030,
      notification: {
        title: 'Descanso acabou',
        navigate: 'https://jlpontes.github.io/gymapp/',
        tag: 'gymapp-timer',
        lang: 'pt-BR',
        dir: 'ltr',
        silent: false,
      },
    })
    expect(ENDERECO_DO_APP).toBe('https://jlpontes.github.io/gymapp/')
    expect(estado.dados.has('fimEm')).toBe(false)
    expect(estado.dados.has('inscricao')).toBe(true)
  })

  it('a inscrição que a Apple diz não valer mais (404/410) é apagada', async () => {
    for (const status of [404, 410]) {
      const { armazem, estado } = await preparado()
      expect(await disparar(armazem, servicoDePush(status).enviar, FIM)).toBe('inscricao_invalida')
      expect(estado.dados.has('inscricao')).toBe(false)
      expect(estado.dados.has('fimEm')).toBe(false)
    }
  })

  it('erro passageiro (429, 5xx, rede) lança para a Cloudflare tentar de novo, sem perder o descanso', async () => {
    for (const status of [429, 500, 503]) {
      const { armazem, estado } = await preparado()
      await expect(disparar(armazem, servicoDePush(status).enviar, FIM)).rejects.toThrow(String(status))
      expect(estado.dados.get('fimEm')).toBe(FIM)
    }
    const { armazem } = await preparado()
    await expect(disparar(armazem, () => Promise.reject(new TypeError('rede caiu')), FIM)).rejects.toThrow('rede caiu')
    // A nova tentativa dá certo
    expect(await disparar(armazem, servicoDePush(201).enviar, FIM + 2000)).toBe('enviado')
  })

  it('outra recusa (ex.: 400) não tenta de novo e vai para o log só com o status e o motivo', async () => {
    const { armazem, estado, inscricao } = await preparado()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await disparar(armazem, servicoDePush(400).enviar, FIM)).toBe('recusado')
    expect(log).toHaveBeenCalledWith('push recusado (400: BadJwtToken)')
    expect(JSON.stringify(log.mock.calls)).not.toContain(inscricao.endpoint)
    log.mockRestore()
    expect(estado.dados.has('fimEm')).toBe(false)
    expect(estado.dados.has('inscricao')).toBe(true)
  })

  it('aviso atrasado demais (passou do TTL) não é mandado', async () => {
    const { armazem } = await preparado()
    const { enviar, pedidos } = servicoDePush(201)
    expect(await disparar(armazem, enviar, FIM + TTL_DO_AVISO * 1000 + 1)).toBe('atrasado')
    expect(pedidos).toHaveLength(0)
  })

  it('sem descanso marcado ou sem inscrição: não manda nada', async () => {
    const { enviar, pedidos } = servicoDePush(201)
    const vazio = armazemDoAviso()
    expect(await disparar(vazio.armazem, enviar, FIM)).toBe('sem_descanso')
    const { armazem } = await preparado()
    await esquecer(armazem)
    await armazem.put('fimEm', FIM)
    expect(await disparar(armazem, enviar, FIM)).toBe('sem_inscricao')
    expect(pedidos).toHaveLength(0)
  })
})
