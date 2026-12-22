import { analisar, ErroDoModelo } from './coach.ts'
import { LIMITE_DIARIO, MAX_CORPO, MODELO_PADRAO, ORIGEM_PERMITIDA } from './config.ts'
import { diaEmBrasilia, SEGUNDOS_PARA_TENTAR_DE_NOVO_COTA, segundosAteVirarODia, type Consumo } from './limite.ts'
import type { ModeloIA, Tipo } from './tipos.ts'
import { validarEntrada } from './validacao.ts'

/** O que o Worker recebe da Cloudflare (segredos, variáveis e ligações). */
export interface Ambiente {
  AI: ModeloIA
  COACH_TOKEN?: string
  MODELO?: string
  LIMITE: { idFromName(nome: string): unknown; get(id: never): { consumir(dia: string, limite: number): Promise<Consumo>; devolver(dia: string): Promise<void> } }
}

export interface Dependencias {
  /** Prompt de sistema, fixo ou montado para cada texto e tipo de análise */
  sistema: string | ((contexto: string, tipo: Tipo) => string)
  agora: number
}

/** Códigos de erro estáveis: o GymApp mostra a mensagem certa a partir deles. */
export type CodigoDeErro =
  | 'nao_autorizado'
  | 'origem_nao_permitida'
  | 'nao_encontrado'
  | 'metodo_nao_permitido'
  | 'tipo_nao_suportado'
  | 'entrada_grande'
  | 'entrada_invalida'
  | 'limite_diario'
  | 'falha_do_modelo'
  | 'cota_da_ia'
  | 'nao_configurado'

function cabecalhosCors(origem: string | null): Record<string, string> {
  if (origem !== ORIGEM_PERMITIDA) return {}
  return {
    'Access-Control-Allow-Origin': ORIGEM_PERMITIDA,
    'Access-Control-Expose-Headers': 'Retry-After',
    Vary: 'Origin',
  }
}

export function json(corpo: unknown, status: number, origem: string | null, extras: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...cabecalhosCors(origem),
      ...extras,
    },
  })
}

export function erro(codigo: CodigoDeErro, mensagem: string, status: number, origem: string | null, extras?: Record<string, string>) {
  return json({ erro: mensagem, codigo }, status, origem, extras)
}

/** Compara o token sem vazar, pelo tempo de resposta, quantas letras acertou. */
export async function tokenConfere(recebido: string, esperado: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(recebido)),
    crypto.subtle.digest('SHA-256', enc.encode(esperado)),
  ])
  const x = new Uint8Array(a)
  const y = new Uint8Array(b)
  let diferenca = 0
  for (let i = 0; i < x.length; i++) diferenca |= x[i]! ^ y[i]!
  return diferenca === 0
}

/**
 * A Cloudflare recusa com "4006: you have used up your daily free allocation of 10,000 neurons"
 * quando a cota grátis do Workers AI acaba. Ela volta aos poucos, em até 24 horas (ver limite.ts).
 */
export function cotaDaIaEsgotada(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e)
  return /\b4006\b|daily free allocation/i.test(msg)
}

export function tokenDoCabecalho(req: Request): string | null {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.get('Authorization') ?? '')
  return m ? m[1]! : null
}

/** Atende uma requisição. Ordem: origem → rota → configuração → token → corpo → limite → modelo. */
export async function tratar(req: Request, env: Ambiente, deps: Dependencias): Promise<Response> {
  const origem = req.headers.get('Origin')
  const { pathname } = new URL(req.url)

  // Navegador de outro site: recusa (curl e apps sem navegador não mandam Origin)
  if (origem !== null && origem !== ORIGEM_PERMITIDA) {
    return erro('origem_nao_permitida', 'Este site não tem permissão para usar o Coach.', 403, null)
  }

  if (pathname !== '/v1/analise') return erro('nao_encontrado', 'Endereço não encontrado. Use POST /v1/analise.', 404, origem)

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...cabecalhosCors(origem),
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    })
  }
  if (req.method !== 'POST') {
    return erro('metodo_nao_permitido', 'Use POST.', 405, origem, { Allow: 'POST, OPTIONS' })
  }

  if (!env.COACH_TOKEN) {
    console.error('COACH_TOKEN não configurado: rode `npx wrangler secret put COACH_TOKEN`')
    return erro('nao_configurado', 'O Coach ainda não foi configurado.', 500, origem)
  }
  const token = tokenDoCabecalho(req)
  if (!token || !(await tokenConfere(token, env.COACH_TOKEN))) {
    return erro('nao_autorizado', 'Token ausente ou errado.', 401, origem, { 'WWW-Authenticate': 'Bearer' })
  }

  if (!(req.headers.get('Content-Type') ?? '').toLowerCase().includes('application/json')) {
    return erro('tipo_nao_suportado', 'Envie JSON (Content-Type: application/json).', 415, origem)
  }
  const declarado = Number(req.headers.get('Content-Length') ?? '0')
  if (declarado > MAX_CORPO) return erro('entrada_grande', 'O pedido é grande demais.', 413, origem)
  const bytes = await req.arrayBuffer()
  if (bytes.byteLength > MAX_CORPO) return erro('entrada_grande', 'O pedido é grande demais.', 413, origem)

  let corpo: unknown
  try {
    corpo = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return erro('entrada_invalida', 'O corpo não é um JSON válido.', 400, origem)
  }
  const entrada = validarEntrada(corpo)
  if (!entrada.ok) {
    return entrada.grande
      ? erro('entrada_grande', entrada.erro, 413, origem)
      : erro('entrada_invalida', entrada.erro, 400, origem)
  }

  // Conta só pedidos autorizados e válidos: quem não tem o token não gasta o limite.
  // O limite é um só para todos os tipos de análise.
  const contador = env.LIMITE.get(env.LIMITE.idFromName('global') as never)
  const dia = diaEmBrasilia(deps.agora)
  const consumo = await contador.consumir(dia, LIMITE_DIARIO)
  if (!consumo.permitido) {
    return erro('limite_diario', `Limite de ${consumo.limite} análises por dia atingido. Volta à meia-noite (Brasília).`, 429, origem, {
      'Retry-After': String(segundosAteVirarODia(deps.agora)),
    })
  }

  try {
    const { analise } = await analisar({
      ai: env.AI,
      modelo: env.MODELO || MODELO_PADRAO,
      sistema: typeof deps.sistema === 'function' ? deps.sistema(entrada.contexto, entrada.tipo) : deps.sistema,
      contexto: entrada.contexto,
      tipo: entrada.tipo,
    })
    return json(analise, 200, origem)
  } catch (e) {
    // A análise não saiu: não conta no limite do dia
    await contador.devolver(dia).catch(() => {})
    if (cotaDaIaEsgotada(e)) {
      return erro('cota_da_ia', 'A cota grátis de IA acabou. Ela volta em até 24 horas.', 503, origem, {
        'Retry-After': String(SEGUNDOS_PARA_TENTAR_DE_NOVO_COTA),
      })
    }
    // Só o tipo do erro vai para o log; o texto dos treinos nunca
    const detalhes = e instanceof ErroDoModelo ? e.detalhes.join('; ') : (e as Error).name
    console.error(`falha do modelo: ${(e as Error).message} (${detalhes})`)
    return erro('falha_do_modelo', 'O Coach não conseguiu responder agora. Tente de novo em instantes.', 502, origem)
  }
}
