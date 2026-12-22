/**
 * Rotas `/v1/timer`: o GymApp avisa quando o descanso acaba e o servidor manda a notificação
 * "Descanso acabou" nessa hora, mesmo com o app congelado (iPhone bloqueado ou outro app na frente).
 * Mesma proteção do Coach: token `Bearer` e CORS só para o GymApp. Não gasta IA nem o limite de 20/dia.
 *
 *   GET    /v1/timer/chave      → { chavePublica }           (applicationServerKey para o app se inscrever)
 *   PUT    /v1/timer            { inscricao, fimEm, seq? }  → { estado: 'agendado', fimEm } | { estado: 'ignorado' }
 *   DELETE /v1/timer            { fimEm?, seq? } ou vazio   → { estado: 'cancelado' } | { estado: 'ignorado' }
 *   DELETE /v1/timer/inscricao                              → { estado: 'apagado' }
 *
 * Não importa nada da Cloudflare (testável no Node). O Durable Object está em src/index.ts e a lógica dele em src/aviso.ts.
 */
import { erro, json, tokenConfere, tokenDoCabecalho } from './app.ts'
import type { Agendamento, Cancelamento, RespostaDoAviso } from './aviso.ts'
import { MAX_ANTECEDENCIA_MS } from './aviso.ts'
import { ORIGEM_PERMITIDA } from './config.ts'
import { deBase64url, type InscricaoDePush } from './webpush.ts'

/** O que a rota usa do Durable Object (chamadas RPC). */
export interface RelogioDoAviso {
  chavePublica(): Promise<string>
  agendar(pedido: Agendamento): Promise<RespostaDoAviso>
  cancelar(pedido: Cancelamento): Promise<RespostaDoAviso>
  esquecer(): Promise<RespostaDoAviso>
}

export interface AmbienteDoTimer {
  COACH_TOKEN?: string
  TIMER: { idFromName(nome: string): unknown; get(id: never): RelogioDoAviso }
}

/** Corpo maior que isso não é uma inscrição de push. */
const MAX_CORPO_TIMER = 4 * 1024

/**
 * Serviços de push aceitos (Apple no iPhone; os outros para testes no computador).
 * O Worker só manda pedidos para esses endereços, nunca para um endereço qualquer.
 */
const SERVICOS_DE_PUSH = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]

export function ehRotaDoTimer(caminho: string): boolean {
  return caminho === '/v1/timer' || caminho.startsWith('/v1/timer/')
}

type Validado<T> = { ok: true; valor: T } | { ok: false; erro: string }

function bytesDe(b64: unknown): number {
  if (typeof b64 !== 'string' || b64.length > 200) return -1
  try {
    const bytes = deBase64url(b64)
    return bytes.length === 65 && bytes[0] !== 4 ? -1 : bytes.length
  } catch {
    return -1
  }
}

function numeroDeOrdem(seq: unknown): Validado<number | undefined> {
  if (seq === undefined) return { ok: true, valor: undefined }
  if (typeof seq !== 'number' || !Number.isFinite(seq) || seq < 0) return { ok: false, erro: '`seq` deve ser um número ≥ 0.' }
  return { ok: true, valor: seq }
}

export function validarInscricao(valor: unknown): Validado<InscricaoDePush> {
  const i = valor as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null
  if (typeof i !== 'object' || i === null || typeof i.endpoint !== 'string' || i.endpoint.length > 2048) {
    return { ok: false, erro: 'Falta a inscrição de push (`inscricao.endpoint`).' }
  }
  let url: URL
  try {
    url = new URL(i.endpoint)
  } catch {
    return { ok: false, erro: 'O endereço da inscrição não é válido.' }
  }
  if (url.protocol !== 'https:' || !SERVICOS_DE_PUSH.some((r) => r.test(url.hostname))) {
    return { ok: false, erro: 'O endereço da inscrição não é de um serviço de push conhecido.' }
  }
  if (bytesDe(i.keys?.p256dh) !== 65 || bytesDe(i.keys?.auth) !== 16) {
    return { ok: false, erro: 'As chaves da inscrição (`keys.p256dh` e `keys.auth`) não são válidas.' }
  }
  return { ok: true, valor: { endpoint: i.endpoint, keys: { p256dh: i.keys!.p256dh as string, auth: i.keys!.auth as string } } }
}

export function validarAgendamento(corpo: unknown, agora: number): Validado<Agendamento> {
  const c = (typeof corpo === 'object' && corpo !== null ? corpo : {}) as Record<string, unknown>
  const inscricao = validarInscricao(c.inscricao)
  if (!inscricao.ok) return inscricao
  const fimEm = c.fimEm
  if (typeof fimEm !== 'number' || !Number.isFinite(fimEm)) {
    return { ok: false, erro: '`fimEm` deve ser o horário do fim do descanso, em milissegundos (Date.now()).' }
  }
  if (fimEm <= agora) return { ok: false, erro: 'O descanso já acabou.' }
  if (fimEm > agora + MAX_ANTECEDENCIA_MS) return { ok: false, erro: 'O descanso pode ter no máximo 30 minutos.' }
  const seq = numeroDeOrdem(c.seq)
  if (!seq.ok) return seq
  return { ok: true, valor: { inscricao: inscricao.valor, fimEm: Math.round(fimEm), ...(seq.valor === undefined ? {} : { seq: seq.valor }) } }
}

export function validarCancelamento(corpo: unknown): Validado<Cancelamento> {
  if (corpo === undefined) return { ok: true, valor: {} }
  if (typeof corpo !== 'object' || corpo === null) return { ok: false, erro: 'O corpo deve ser um objeto JSON.' }
  const c = corpo as Record<string, unknown>
  if (c.fimEm !== undefined && (typeof c.fimEm !== 'number' || !Number.isFinite(c.fimEm))) {
    return { ok: false, erro: '`fimEm` deve ser um número.' }
  }
  const seq = numeroDeOrdem(c.seq)
  if (!seq.ok) return seq
  return {
    ok: true,
    valor: {
      ...(c.fimEm === undefined ? {} : { fimEm: Math.round(c.fimEm as number) }),
      ...(seq.valor === undefined ? {} : { seq: seq.valor }),
    },
  }
}

/** Lê o corpo JSON (opcional no DELETE). `undefined` = sem corpo. */
async function lerCorpo(req: Request, origem: string | null): Promise<{ corpo: unknown } | Response> {
  const declarado = Number(req.headers.get('Content-Length') ?? '0')
  if (declarado > MAX_CORPO_TIMER) return erro('entrada_grande', 'O pedido é grande demais.', 413, origem)
  const bytes = await req.arrayBuffer()
  if (bytes.byteLength > MAX_CORPO_TIMER) return erro('entrada_grande', 'O pedido é grande demais.', 413, origem)
  if (bytes.byteLength === 0) return { corpo: undefined }
  if (!(req.headers.get('Content-Type') ?? '').toLowerCase().includes('application/json')) {
    return erro('tipo_nao_suportado', 'Envie JSON (Content-Type: application/json).', 415, origem)
  }
  try {
    return { corpo: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return erro('entrada_invalida', 'O corpo não é um JSON válido.', 400, origem)
  }
}

const METODOS: Record<string, string> = {
  '/v1/timer': 'PUT, DELETE, OPTIONS',
  '/v1/timer/chave': 'GET, OPTIONS',
  '/v1/timer/inscricao': 'DELETE, OPTIONS',
}

/** Atende `/v1/timer*`. Ordem: origem → rota → pré-voo → método → configuração → token → corpo → relógio. */
export async function tratarTimer(req: Request, env: AmbienteDoTimer, deps: { agora: number }): Promise<Response> {
  const origem = req.headers.get('Origin')
  const { pathname } = new URL(req.url)

  if (origem !== null && origem !== ORIGEM_PERMITIDA) {
    return erro('origem_nao_permitida', 'Este site não tem permissão para usar o Coach.', 403, null)
  }

  const permitidos = METODOS[pathname]
  if (!permitidos) return erro('nao_encontrado', 'Endereço não encontrado.', 404, origem)

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...(origem === ORIGEM_PERMITIDA ? { 'Access-Control-Allow-Origin': ORIGEM_PERMITIDA, Vary: 'Origin' } : {}),
        'Access-Control-Allow-Methods': permitidos,
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    })
  }
  if (!permitidos.split(', ').includes(req.method)) {
    return erro('metodo_nao_permitido', `Use ${permitidos.replace(', OPTIONS', '')}.`, 405, origem, { Allow: permitidos })
  }

  if (!env.COACH_TOKEN) {
    console.error('COACH_TOKEN não configurado: rode `npx wrangler secret put COACH_TOKEN`')
    return erro('nao_configurado', 'O Coach ainda não foi configurado.', 500, origem)
  }
  const token = tokenDoCabecalho(req)
  if (!token || !(await tokenConfere(token, env.COACH_TOKEN))) {
    return erro('nao_autorizado', 'Token ausente ou errado.', 401, origem, { 'WWW-Authenticate': 'Bearer' })
  }

  const relogio = env.TIMER.get(env.TIMER.idFromName('global') as never)

  if (pathname === '/v1/timer/chave') return json({ chavePublica: await relogio.chavePublica() }, 200, origem)
  if (pathname === '/v1/timer/inscricao') return json(await relogio.esquecer(), 200, origem)

  const lido = await lerCorpo(req, origem)
  if (lido instanceof Response) return lido

  if (req.method === 'PUT') {
    if (lido.corpo === undefined) return erro('entrada_invalida', 'Envie { inscricao, fimEm }.', 400, origem)
    const pedido = validarAgendamento(lido.corpo, deps.agora)
    if (!pedido.ok) return erro('entrada_invalida', pedido.erro, 400, origem)
    return json(await relogio.agendar(pedido.valor), 200, origem)
  }

  const pedido = validarCancelamento(lido.corpo)
  if (!pedido.ok) return erro('entrada_invalida', pedido.erro, 400, origem)
  return json(await relogio.cancelar(pedido.valor), 200, origem)
}
