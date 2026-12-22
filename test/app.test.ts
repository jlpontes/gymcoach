import { describe, expect, it } from 'vitest'
import { cotaDaIaEsgotada, tratar, tokenConfere } from '../src/app.ts'
import { LIMITE_DIARIO, MAX_CONTEXTO, ORIGEM_PERMITIDA } from '../src/config.ts'
import { lerCasos } from '../avaliacao/casos.ts'
import type { Tipo } from '../src/tipos.ts'
import { ambiente, ANALISE_BOA, CONTEXTO, modeloSimulado, pedido, TOKEN } from './simulados.ts'

const deps = { sistema: 'prompt de teste', agora: Date.UTC(2026, 11, 17, 15, 0) }
const respostaBoa = { response: JSON.stringify(ANALISE_BOA) }

describe('POST /v1/analise', () => {
  it('devolve a análise no formato combinado', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai), deps)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('application/json')
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toEqual(ANALISE_BOA)
    expect(chamadas[0]?.modelo).toBe('@cf/openai/gpt-oss-120b')
  })

  it('monta o prompt de sistema para cada texto de treinos', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const vistos: string[] = []
    const sistema = (contexto: string) => {
      vistos.push(contexto)
      return 'prompt sob medida'
    }
    await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai), { ...deps, sistema })
    expect(vistos).toEqual([CONTEXTO])
    expect(JSON.stringify(chamadas[0]!.entrada)).toContain('prompt sob medida')
  })

  it('usa o modelo configurado na variável MODELO', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai, { MODELO: '@cf/openai/gpt-oss-20b' }), deps)
    expect(chamadas[0]?.modelo).toBe('@cf/openai/gpt-oss-20b')
  })
})

describe('tipos de análise', () => {
  const corpo = lerCasos().find((c) => c.tipo === 'corpo')!
  const respostaDoCorpo = { response: JSON.stringify({ resumo: 'Peso subindo no ritmo certo.', exercicios: [], alertas: [] }) }

  it('sem tipo: análise de treino (o app 0.4.2 continua igual)', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const vistos: [string, Tipo][] = []
    const sistema = (contexto: string, tipo: Tipo) => (vistos.push([contexto, tipo]), 'prompt')
    expect((await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai), { ...deps, sistema })).status).toBe(200)
    expect(vistos).toEqual([[CONTEXTO, 'treino']])
  })

  it('com tipo: monta o prompt do tipo e confere a resposta do tipo', async () => {
    const { ai, chamadas } = modeloSimulado(respostaDoCorpo)
    const vistos: Tipo[] = []
    const sistema = (_contexto: string, tipo: Tipo) => (vistos.push(tipo), `prompt de ${tipo}`)
    const res = await tratar(pedido({ contexto: corpo.contexto, tipo: 'corpo' }), ambiente(ai), { ...deps, sistema })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ resumo: 'Peso subindo no ritmo certo.', exercicios: [], alertas: [] })
    expect(vistos).toEqual(['corpo'])
    expect(JSON.stringify(chamadas[0]!.entrada)).toContain('Analise os dados do corpo abaixo')
  })

  it('tipo desconhecido ou texto fora do contrato do tipo: 400 sem chamar o modelo nem gastar o limite', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const env = ambiente(ai)
    for (const corpoDoPedido of [{ contexto: CONTEXTO, tipo: 'semana' }, { contexto: CONTEXTO, tipo: 'corpo' }]) {
      const res = await tratar(pedido(corpoDoPedido), env, deps)
      expect(res.status).toBe(400)
      expect(await res.json()).toMatchObject({ codigo: 'entrada_invalida' })
    }
    expect(chamadas).toHaveLength(0)
  })

  it(`o limite de ${LIMITE_DIARIO} por dia é um só para todos os tipos`, async () => {
    const { ai } = modeloSimulado(respostaDoCorpo)
    const env = ambiente(ai)
    for (let i = 0; i < LIMITE_DIARIO; i++) {
      const p = i % 2 ? pedido({ contexto: CONTEXTO }) : pedido({ contexto: corpo.contexto, tipo: 'corpo' })
      expect((await tratar(p, env, deps)).status).toBe(200)
    }
    expect((await tratar(pedido({ contexto: corpo.contexto, tipo: 'corpo' }), env, deps)).status).toBe(429)
    expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(429)
  })
})

describe('token', () => {
  it('sem token: 401 e o modelo não é chamado', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: CONTEXTO }, { token: null }), ambiente(ai), deps)
    expect(res.status).toBe(401)
    expect(res.headers.get('WWW-Authenticate')).toBe('Bearer')
    expect(await res.json()).toMatchObject({ codigo: 'nao_autorizado' })
    expect(chamadas).toHaveLength(0)
  })

  it('token errado: 401', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: CONTEXTO }, { token: `${TOKEN}x` }), ambiente(ai), deps)
    expect(res.status).toBe(401)
  })

  it('sem o segredo COACH_TOKEN no Worker: recusa tudo (500), nunca libera', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai, { COACH_TOKEN: '' }), deps)
    expect(res.status).toBe(500)
    expect(chamadas).toHaveLength(0)
  })

  it('compara tokens corretamente', async () => {
    expect(await tokenConfere('abc', 'abc')).toBe(true)
    expect(await tokenConfere('abc', 'abd')).toBe(false)
    expect(await tokenConfere('', 'abc')).toBe(false)
  })
})

describe('CORS', () => {
  it('pré-voo do GymApp: libera Authorization e Content-Type', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido(null, { metodo: 'OPTIONS', origem: ORIGEM_PERMITIDA, token: null, tipo: '' }), ambiente(ai), deps)
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('Authorization')
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('POST')
  })

  it('resposta para o GymApp leva o cabeçalho de CORS (inclusive nos erros)', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const ok = await tratar(pedido({ contexto: CONTEXTO }, { origem: ORIGEM_PERMITIDA }), ambiente(ai), deps)
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
    const semToken = await tratar(pedido({ contexto: CONTEXTO }, { origem: ORIGEM_PERMITIDA, token: null }), ambiente(ai), deps)
    expect(semToken.status).toBe(401)
    expect(semToken.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
  })

  it('outro site: 403, sem cabeçalho de CORS, mesmo com o token certo', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    for (const origem of ['https://exemplo.com', 'http://jlpontes.github.io', 'https://jlpontes.github.io.malicioso.com']) {
      const res = await tratar(pedido({ contexto: CONTEXTO }, { origem }), ambiente(ai), deps)
      expect(res.status).toBe(403)
      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
    }
    const pre = await tratar(pedido(null, { metodo: 'OPTIONS', origem: 'https://exemplo.com', token: null }), ambiente(ai), deps)
    expect(pre.status).toBe(403)
    expect(chamadas).toHaveLength(0)
  })
})

describe('entrada', () => {
  it.each([
    ['JSON quebrado', '{"contexto": '],
    ['sem contexto', {}],
    ['contexto não é texto', { contexto: 123 }],
    ['contexto vazio', { contexto: '   ' }],
    ['campo a mais', { contexto: CONTEXTO, modelo: 'outro' }],
    ['lista em vez de objeto', [CONTEXTO]],
  ])('%s: 400', async (_nome, corpo) => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido(corpo), ambiente(ai), deps)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ codigo: 'entrada_invalida' })
    expect(chamadas).toHaveLength(0)
  })

  it('contexto grande demais: 413', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: 'x'.repeat(MAX_CONTEXTO + 1) }), ambiente(ai), deps)
    expect(res.status).toBe(413)
  })

  it('corpo grande demais: 413 sem ler o modelo', async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: 'á'.repeat(40_000) }), ambiente(ai), deps)
    expect(res.status).toBe(413)
    expect(chamadas).toHaveLength(0)
  })

  it('sem Content-Type JSON: 415', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const res = await tratar(pedido({ contexto: CONTEXTO }, { tipo: 'text/plain' }), ambiente(ai), deps)
    expect(res.status).toBe(415)
  })

  it('outro endereço: 404; GET: 405', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    expect((await tratar(pedido(null, { caminho: '/', metodo: 'GET' }), ambiente(ai), deps)).status).toBe(404)
    const get = await tratar(pedido(null, { metodo: 'GET' }), ambiente(ai), deps)
    expect(get.status).toBe(405)
    expect(get.headers.get('Allow')).toContain('POST')
  })
})

describe('limite diário', () => {
  it(`${LIMITE_DIARIO} análises por dia; a seguinte recebe 429 com Retry-After`, async () => {
    const { ai, chamadas } = modeloSimulado(respostaBoa)
    const env = ambiente(ai)
    for (let i = 0; i < LIMITE_DIARIO; i++) {
      expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(200)
    }
    const res = await tratar(pedido({ contexto: CONTEXTO }), env, deps)
    expect(res.status).toBe(429)
    expect(await res.json()).toMatchObject({ codigo: 'limite_diario' })
    // 15h UTC = 12h em Brasília: faltam 12 horas para virar o dia
    expect(res.headers.get('Retry-After')).toBe(String(12 * 3600))
    expect(chamadas).toHaveLength(LIMITE_DIARIO)
    // no dia seguinte volta
    const amanha = await tratar(pedido({ contexto: CONTEXTO }), env, { ...deps, agora: deps.agora + 24 * 3600 * 1000 })
    expect(amanha.status).toBe(200)
  })

  it('pedido sem token ou inválido não gasta o limite', async () => {
    const { ai } = modeloSimulado(respostaBoa)
    const env = ambiente(ai)
    for (let i = 0; i < LIMITE_DIARIO + 5; i++) {
      await tratar(pedido({ contexto: CONTEXTO }, { token: 'errado' }), env, deps)
      await tratar(pedido({}), env, deps)
    }
    expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(200)
  })

  it('análise que falhou não gasta o limite', async () => {
    const { ai: quebrado } = modeloSimulado(new Error('3040: capacidade esgotada'))
    const { ai: bom } = modeloSimulado(respostaBoa)
    const env = ambiente(quebrado)
    for (let i = 0; i < LIMITE_DIARIO + 5; i++) {
      expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(502)
    }
    env.AI = bom
    for (let i = 0; i < LIMITE_DIARIO; i++) {
      expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(200)
    }
    expect((await tratar(pedido({ contexto: CONTEXTO }), env, deps)).status).toBe(429)
  })
})

describe('falhas do modelo', () => {
  it('modelo fora do ar: 502 com mensagem clara', async () => {
    const { ai } = modeloSimulado(new Error('3040: capacidade esgotada'))
    const res = await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai), deps)
    expect(res.status).toBe(502)
    expect(await res.json()).toMatchObject({ codigo: 'falha_do_modelo' })
  })

  it('cota grátis do Workers AI acabou: 503 cota_da_ia, sem prometer horário fixo (tentar de novo em 1 hora)', async () => {
    const { ai, chamadas } = modeloSimulado(
      new Error('4006: you have used up your daily free allocation of 10,000 neurons, please upgrade to Cloudflare\'s Workers Paid plan'),
    )
    const res = await tratar(pedido({ contexto: CONTEXTO }, { origem: ORIGEM_PERMITIDA }), ambiente(ai), deps)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ codigo: 'cota_da_ia', erro: 'A cota grátis de IA acabou. Ela volta em até 24 horas.' })
    expect(res.headers.get('Retry-After')).toBe('3600')
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEM_PERMITIDA)
    expect(chamadas).toHaveLength(1) // não insiste
  })

  it('reconhece o erro de cota da Cloudflare e nenhum outro', () => {
    expect(cotaDaIaEsgotada(new Error('AiError: 4006: you have used up your daily free allocation'))).toBe(true)
    expect(cotaDaIaEsgotada(new Error('3040: capacidade esgotada'))).toBe(false)
    expect(cotaDaIaEsgotada(new Error('o modelo não devolveu uma análise válida'))).toBe(false)
  })

  it('modelo responde fora do formato duas vezes: 502', async () => {
    const { ai, chamadas } = modeloSimulado({ response: 'não sei' })
    const res = await tratar(pedido({ contexto: CONTEXTO }), ambiente(ai), deps)
    expect(res.status).toBe(502)
    expect(chamadas).toHaveLength(2)
  })
})
