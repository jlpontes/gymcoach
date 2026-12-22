/**
 * Aviso de fim do descanso com o app em segundo plano: a lógica do Durable Object `TimerAviso`
 * (src/index.ts). Um objeto só ("global"): o dono tem um iPhone e um descanso de cada vez.
 *
 * O que fica guardado (SQLite do Durable Object), e nada mais:
 * - `inscricao`: a inscrição de push do iPhone (endereço no serviço de push da Apple + 2 chaves públicas);
 * - `fimEm`: o horário em que o descanso atual acaba (e o alarme marcado para essa hora);
 * - `seq`: o número de ordem do último pedido (para um pedido atrasado não desfazer um mais novo);
 * - `vapid`: as chaves do próprio servidor (geradas aqui; a privada nunca sai).
 * Nada de exercício, carga, repetições ou nome. A inscrição é apagada quando a Apple diz que ela
 * não vale mais (404/410) ou quando o app desliga o aviso (`esquecer`).
 */
import { ORIGEM_PERMITIDA } from './config.ts'
import { gerarChavesVapid, pedidoDePush, type ChavesVapid, type InscricaoDePush } from './webpush.ts'

/** Endereço do GymApp: abre ao tocar na notificação e serve de contato (`sub`) da VAPID. */
export const ENDERECO_DO_APP = `${ORIGEM_PERMITIDA}/gymapp/`

/** Segundos que a Apple guarda o aviso se o iPhone estiver sem rede. Mais que isso, já não serve. */
export const TTL_DO_AVISO = 60

/** Descanso mais longo que dá para agendar (isometria e descansos longos cabem com folga). */
export const MAX_ANTECEDENCIA_MS = 30 * 60 * 1000

/**
 * A mensagem do aviso, sempre igual: nada do treino vai junto.
 * Formato Declarative Web Push (iOS 18.4+ mostra sem acordar o app). Navegadores sem esse formato
 * entregam o mesmo JSON ao evento `push` do service worker, que mostra `notification.title`.
 */
export const MENSAGEM_DO_AVISO = {
  web_push: 8030,
  notification: {
    title: 'Descanso acabou',
    navigate: ENDERECO_DO_APP,
    tag: 'gymapp-timer',
    lang: 'pt-BR',
    dir: 'ltr',
    silent: false,
  },
} as const

/** O pedaço do armazenamento do Durable Object que o aviso usa (permite simular nos testes). */
export interface ArmazemDoAviso {
  get<T>(chave: string): Promise<T | undefined>
  put<T>(chave: string, valor: T): Promise<void>
  delete(chave: string): Promise<boolean>
  setAlarm(horario: number): Promise<void>
  deleteAlarm(): Promise<void>
}

export type EnviarHttp = (url: string, init: RequestInit) => Promise<Response>

export interface Agendamento {
  inscricao: InscricaoDePush
  fimEm: number
  seq?: number
}

export interface Cancelamento {
  /** Se vier, só cancela se o descanso marcado for este (um "Pular" atrasado não apaga o descanso novo) */
  fimEm?: number
  seq?: number
}

export type RespostaDoAviso =
  | { estado: 'agendado'; fimEm: number }
  | { estado: 'cancelado' }
  | { estado: 'apagado' }
  | { estado: 'ignorado' }

export type ResultadoDoDisparo = 'enviado' | 'sem_descanso' | 'sem_inscricao' | 'atrasado' | 'inscricao_invalida' | 'recusado'

/** As chaves VAPID: criadas na primeira vez e guardadas para sempre (o app guarda a pública). */
export async function chavesVapid(armazem: ArmazemDoAviso): Promise<ChavesVapid> {
  const salvas = await armazem.get<ChavesVapid>('vapid')
  if (salvas) return salvas
  const novas = await gerarChavesVapid()
  await armazem.put('vapid', novas)
  return novas
}

export async function chavePublica(armazem: ArmazemDoAviso): Promise<string> {
  return (await chavesVapid(armazem)).publica
}

/** Pedido mais velho que o último atendido? Então ele chegou atrasado e não vale mais. */
async function chegouAtrasado(armazem: ArmazemDoAviso, seq: number | undefined): Promise<boolean> {
  if (seq === undefined) return false
  const ultimo = await armazem.get<number>('seq')
  if (ultimo !== undefined && seq < ultimo) return true
  await armazem.put('seq', seq)
  return false
}

/** Agenda (ou reagenda: o alarme novo substitui o anterior) o aviso para `fimEm`. */
export async function agendar(armazem: ArmazemDoAviso, pedido: Agendamento): Promise<RespostaDoAviso> {
  if (await chegouAtrasado(armazem, pedido.seq)) return { estado: 'ignorado' }
  const { endpoint, keys } = pedido.inscricao
  await armazem.put<InscricaoDePush>('inscricao', { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } })
  await armazem.put('fimEm', pedido.fimEm)
  await armazem.setAlarm(pedido.fimEm)
  return { estado: 'agendado', fimEm: pedido.fimEm }
}

/** Cancela o aviso marcado (Pular, fim do treino, app na tela no fim). Repetir não faz mal. */
export async function cancelar(armazem: ArmazemDoAviso, pedido: Cancelamento): Promise<RespostaDoAviso> {
  if (await chegouAtrasado(armazem, pedido.seq)) return { estado: 'ignorado' }
  if (pedido.fimEm !== undefined) {
    const marcado = await armazem.get<number>('fimEm')
    if (marcado !== undefined && marcado !== pedido.fimEm) return { estado: 'ignorado' }
  }
  await armazem.deleteAlarm()
  await armazem.delete('fimEm')
  return { estado: 'cancelado' }
}

/** O app desligou o aviso: apaga a inscrição e o descanso marcado (as chaves do servidor ficam). */
export async function esquecer(armazem: ArmazemDoAviso): Promise<RespostaDoAviso> {
  await armazem.deleteAlarm()
  await armazem.delete('fimEm')
  await armazem.delete('inscricao')
  await armazem.delete('seq')
  return { estado: 'apagado' }
}

/**
 * Hora do alarme: manda o push. Erro passageiro (rede, 429, 5xx) lança, e a Cloudflare tenta de novo
 * sozinha; se a nova tentativa já passou do TTL, desiste (aviso velho não serve).
 */
export async function disparar(armazem: ArmazemDoAviso, enviar: EnviarHttp, agora: number): Promise<ResultadoDoDisparo> {
  const fimEm = await armazem.get<number>('fimEm')
  if (fimEm === undefined) return 'sem_descanso'
  const inscricao = await armazem.get<InscricaoDePush>('inscricao')
  if (!inscricao) {
    await armazem.delete('fimEm')
    return 'sem_inscricao'
  }
  if (agora - fimEm > TTL_DO_AVISO * 1000) {
    await armazem.delete('fimEm')
    return 'atrasado'
  }

  const { url, init } = await pedidoDePush(inscricao, MENSAGEM_DO_AVISO, await chavesVapid(armazem), agora, {
    ttl: TTL_DO_AVISO,
    urgencia: 'high',
    contato: ENDERECO_DO_APP,
  })
  const resposta = await enviar(url, init)
  // Nunca vai para o log o endereço da inscrição: só o status e o motivo que o serviço de push deu
  if (resposta.status === 429 || resposta.status >= 500) {
    throw new Error(`serviço de push indisponível (${resposta.status}); a Cloudflare tenta de novo`)
  }
  await armazem.delete('fimEm')
  if (resposta.ok) return 'enviado'
  if (resposta.status === 404 || resposta.status === 410) {
    await armazem.delete('inscricao')
    return 'inscricao_invalida'
  }
  console.error(`push recusado (${resposta.status}${await motivo(resposta)})`)
  return 'recusado'
}

/** O motivo que a Apple manda no corpo (ex.: `{"reason":"BadJwtToken"}`), se houver. */
async function motivo(resposta: Response): Promise<string> {
  try {
    const corpo = (await resposta.json()) as { reason?: unknown }
    return typeof corpo.reason === 'string' ? `: ${corpo.reason.slice(0, 60)}` : ''
  } catch {
    return ''
  }
}
