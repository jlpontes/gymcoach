import { describe, expect, it } from 'vitest'
import { ORIGEM_PERMITIDA } from '../src/config.ts'
import { ehRotaDoTimer, tratarTimer } from '../src/timer.ts'
import { TOKEN } from './simulados.ts'
import { ambienteDoTimer, inscricaoDeTeste } from './timer-simulados.ts'

const AGORA = Date.UTC(2026, 11, 21, 15, 0)
const deps = { agora: AGORA }

function pedido(
  caminho: string,
  metodo: string,
  corpo?: unknown,
  opcoes: { token?: string | null; origem?: string | null; tipo?: string } = {},
): Request {
  const headers: Record<string, string> = {}
  const token = opcoes.token === undefined ? TOKEN : opcoes.token
  if (token) headers.Authorization = `Bearer ${token}`
  const origem = opcoes.origem === undefined ? ORIGEM_PERMITIDA : opcoes.origem
  if (origem) headers.Origin = origem
  if (corpo !== undefined) headers['Content-Type'] = opcoes.tipo ?? 'application/json'
  return new Request(`https://coach.exemplo.dev${caminho}`, {
    method: metodo,
    headers,
    ...(corpo === undefined ? {} : { body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }),
  })
}

describe('rotas do timer', () => {
  it('reconhece só /v1/timer e o que vem abaixo dele', () => {
    expect(ehRotaDoTimer('/v1/timer')).toBe(true)
    expect(ehRotaDoTimer('/v1/timer/chave')).toBe(true)
    expect(ehRotaDoTimer('/v1/analise')).toBe(false)
    expect(ehRotaDoTimer('/v1/timerx')).toBe(false)
  })

  it('GET /v1/timer/chave devolve a chave pública (sempre a mesma)', async () => {
    const { env } = ambienteDoTimer()
    const r1 = await tratarTimer(pedido('/v1/timer/chave', 'GET'), env, deps)
    expect(r1.status).toBe(200)
    expect(r1.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
    expect(r1.headers.get('Cache-Control')).toBe('no-store')
    const { chavePublica } = (await r1.json()) as { chavePublica: string }
    expect(chavePublica).toMatch(/^B[\w-]{86}$/)
    const r2 = await tratarTimer(pedido('/v1/timer/chave', 'GET'), env, deps)
    expect(await r2.json()).toEqual({ chavePublica })
  })

  it('PUT agenda, PUT de novo reagenda, DELETE cancela', async () => {
    const { env, estado, nomes } = ambienteDoTimer()
    const { inscricao } = await inscricaoDeTeste()
    const fimEm = AGORA + 90_000

    const r1 = await tratarTimer(pedido('/v1/timer', 'PUT', { inscricao, fimEm }), env, deps)
    expect(r1.status).toBe(200)
    expect(await r1.json()).toEqual({ estado: 'agendado', fimEm })
    expect(estado.alarme).toBe(fimEm)

    const r2 = await tratarTimer(pedido('/v1/timer', 'PUT', { inscricao, fimEm: fimEm + 15_000, seq: 2 }), env, deps)
    expect(await r2.json()).toEqual({ estado: 'agendado', fimEm: fimEm + 15_000 })
    expect(estado.alarme).toBe(fimEm + 15_000)

    const r3 = await tratarTimer(pedido('/v1/timer', 'DELETE', { fimEm: fimEm + 15_000, seq: 3 }), env, deps)
    expect(await r3.json()).toEqual({ estado: 'cancelado' })
    expect(estado.alarme).toBeNull()
    expect(nomes.every((n) => n === 'global')).toBe(true)
  })

  it('DELETE sem corpo também cancela', async () => {
    const { env, estado } = ambienteDoTimer()
    const { inscricao } = await inscricaoDeTeste()
    await tratarTimer(pedido('/v1/timer', 'PUT', { inscricao, fimEm: AGORA + 60_000 }), env, deps)
    const r = await tratarTimer(pedido('/v1/timer', 'DELETE'), env, deps)
    expect(await r.json()).toEqual({ estado: 'cancelado' })
    expect(estado.alarme).toBeNull()
  })

  it('DELETE /v1/timer/inscricao apaga a inscrição e o alarme', async () => {
    const { env, estado } = ambienteDoTimer()
    const { inscricao } = await inscricaoDeTeste()
    await tratarTimer(pedido('/v1/timer', 'PUT', { inscricao, fimEm: AGORA + 60_000 }), env, deps)
    const r = await tratarTimer(pedido('/v1/timer/inscricao', 'DELETE'), env, deps)
    expect(await r.json()).toEqual({ estado: 'apagado' })
    expect(estado.alarme).toBeNull()
    expect(estado.dados.has('inscricao')).toBe(false)
  })
})

describe('validação do agendamento', () => {
  async function put(corpo: unknown) {
    const { env, estado } = ambienteDoTimer()
    const r = await tratarTimer(pedido('/v1/timer', 'PUT', corpo), env, deps)
    return { status: r.status, corpo: (await r.json()) as { codigo?: string }, estado }
  }

  it('fim no passado ou mais de 30 minutos à frente: 400', async () => {
    const { inscricao } = await inscricaoDeTeste()
    for (const fimEm of [AGORA, AGORA - 1000, AGORA + 30 * 60_000 + 1, '90', null]) {
      const r = await put({ inscricao, fimEm })
      expect(r.status).toBe(400)
      expect(r.corpo.codigo).toBe('entrada_invalida')
      expect(r.estado.alarme).toBeNull()
    }
    expect((await put({ inscricao, fimEm: AGORA + 30 * 60_000 })).status).toBe(200)
  })

  it('inscrição de um endereço que não é serviço de push: 400 (o Worker nunca chama endereço qualquer)', async () => {
    for (const endpoint of ['https://exemplo.com/push', 'http://web.push.apple.com/x', 'https://web.push.apple.com.exemplo.com/x', 'nada']) {
      const { inscricao } = await inscricaoDeTeste(endpoint)
      expect((await put({ inscricao, fimEm: AGORA + 60_000 })).status).toBe(400)
    }
    for (const endpoint of ['https://web.push.apple.com/x', 'https://fcm.googleapis.com/fcm/send/x']) {
      const { inscricao } = await inscricaoDeTeste(endpoint)
      expect((await put({ inscricao, fimEm: AGORA + 60_000 })).status).toBe(200)
    }
  })

  it('chaves da inscrição inválidas ou faltando: 400', async () => {
    const { inscricao } = await inscricaoDeTeste()
    const fimEm = AGORA + 60_000
    expect((await put({ fimEm })).status).toBe(400)
    expect((await put({ inscricao: { endpoint: inscricao.endpoint }, fimEm })).status).toBe(400)
    expect((await put({ inscricao: { ...inscricao, keys: { ...inscricao.keys, auth: 'AAAA' } }, fimEm })).status).toBe(400)
    expect((await put({ inscricao: { ...inscricao, keys: { ...inscricao.keys, p256dh: '***' } }, fimEm })).status).toBe(400)
    expect((await put({ inscricao, fimEm, seq: -1 })).status).toBe(400)
  })

  it('PUT sem corpo, JSON quebrado ou corpo grande: 400/400/413', async () => {
    const { env } = ambienteDoTimer()
    expect((await tratarTimer(pedido('/v1/timer', 'PUT'), env, deps)).status).toBe(400)
    expect((await tratarTimer(pedido('/v1/timer', 'PUT', '{quebrado'), env, deps)).status).toBe(400)
    expect((await tratarTimer(pedido('/v1/timer', 'PUT', { x: 'a'.repeat(5000) }), env, deps)).status).toBe(413)
    expect((await tratarTimer(pedido('/v1/timer', 'PUT', { x: 1 }, { tipo: 'text/plain' }), env, deps)).status).toBe(415)
  })
})

describe('proteção (a mesma do Coach)', () => {
  it('sem token: 401 e nada é agendado', async () => {
    const { env, estado } = ambienteDoTimer()
    const { inscricao } = await inscricaoDeTeste()
    for (const [caminho, metodo, corpo] of [
      ['/v1/timer/chave', 'GET', undefined],
      ['/v1/timer', 'PUT', { inscricao, fimEm: AGORA + 60_000 }],
      ['/v1/timer', 'DELETE', undefined],
      ['/v1/timer/inscricao', 'DELETE', undefined],
    ] as const) {
      const r = await tratarTimer(pedido(caminho, metodo, corpo, { token: null }), env, deps)
      expect(r.status).toBe(401)
      expect(r.headers.get('WWW-Authenticate')).toBe('Bearer')
      expect(await r.json()).toMatchObject({ codigo: 'nao_autorizado' })
    }
    expect(estado.alarme).toBeNull()
    expect(estado.dados.size).toBe(0)
  })

  it('token errado: 401', async () => {
    const { env } = ambienteDoTimer()
    expect((await tratarTimer(pedido('/v1/timer/chave', 'GET', undefined, { token: `${TOKEN}x` }), env, deps)).status).toBe(401)
  })

  it('sem o segredo COACH_TOKEN no Worker: recusa (500), nunca libera', async () => {
    const { env } = ambienteDoTimer({ COACH_TOKEN: '' })
    expect((await tratarTimer(pedido('/v1/timer/chave', 'GET'), env, deps)).status).toBe(500)
  })

  it('outro site: 403 sem cabeçalho de CORS, nem no pré-voo', async () => {
    const { env, estado } = ambienteDoTimer()
    const { inscricao } = await inscricaoDeTeste()
    for (const r of [
      await tratarTimer(pedido('/v1/timer', 'PUT', { inscricao, fimEm: AGORA + 60_000 }, { origem: 'https://outro.site' }), env, deps),
      await tratarTimer(pedido('/v1/timer', 'OPTIONS', undefined, { origem: 'https://outro.site', token: null }), env, deps),
    ]) {
      expect(r.status).toBe(403)
      expect(r.headers.get('Access-Control-Allow-Origin')).toBeNull()
    }
    expect(estado.alarme).toBeNull()
  })

  it('pré-voo do GymApp: libera os métodos de cada rota, Authorization e Content-Type', async () => {
    const { env } = ambienteDoTimer()
    const r = await tratarTimer(pedido('/v1/timer', 'OPTIONS', undefined, { token: null }), env, deps)
    expect(r.status).toBe(204)
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
    expect(r.headers.get('Access-Control-Allow-Methods')).toBe('PUT, DELETE, OPTIONS')
    expect(r.headers.get('Access-Control-Allow-Headers')).toContain('Authorization')
    const chave = await tratarTimer(pedido('/v1/timer/chave', 'OPTIONS', undefined, { token: null }), env, deps)
    expect(chave.headers.get('Access-Control-Allow-Methods')).toBe('GET, OPTIONS')
  })

  it('método errado: 405 com Allow; endereço desconhecido: 404', async () => {
    const { env } = ambienteDoTimer()
    const r = await tratarTimer(pedido('/v1/timer', 'GET'), env, deps)
    expect(r.status).toBe(405)
    expect(r.headers.get('Allow')).toBe('PUT, DELETE, OPTIONS')
    expect((await tratarTimer(pedido('/v1/timer/outra', 'GET'), env, deps)).status).toBe(404)
  })
})
