import type { Ambiente } from '../src/app.ts'
import { consumir, devolver, type Armazem } from '../src/limite.ts'
import type { Analise, ModeloIA } from '../src/tipos.ts'

/** Texto no formato do GymApp (src/lib/coach.ts), curto, para os testes. */
export const CONTEXTO = [
  'Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise meu treino, aponte onde subir ou manter carga e qualquer sinal de estagnação.',
  '',
  '# Treino de hoje',
  '## Treino A — Ombros e Tronco — qui., 08 out. · 55 min · volume 4200 kg',
  '- [Supersérie A] Supino Inclinado com Halteres (3× 6-8): 20kg×8, 20kg×8, 20kg×8 · RIR 1 · ✅ meta batida',
  '- [Supersérie B] Puxada Alta Pronada (3× 6-8): 40kg×8, 40kg×7, 40kg×6 · RIR 1',
].join('\n')

/** O mesmo texto, com a seção de fatos que a versão nova do app manda (dor no ombro no check-in). */
export const CONTEXTO_COM_FATOS = CONTEXTO.replace(
  '# Treino de hoje',
  [
    '# Fatos calculados pelo app',
    'Contas exatas do GymApp em 14/12/2026. Use estes números, não recalcule.',
    '- Último treino: hoje (14/12); intervalo até o treino anterior: 3 dias.',
    '- Check-in do treino em foco: Dor ou lesão · dor em: ombro.',
    '',
    '## Próximo treino de cada exercício (motor de carga do app)',
    'Formato: nome | ações permitidas ao Coach | decisão do app | observações.',
    '- Supino Inclinado com Halteres | permitido: manter, reduzir | app: subir para 22 kg (Bateu a meta da última vez) | recorde 20 kg × 8 (recorde nunca muda); dor: dor no check-in (ombro)',
    '- Puxada Alta Pronada | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez)',
    '',
    '# Treino de hoje',
  ].join('\n'),
)

export const ANALISE_BOA: Analise = {
  resumo: 'Bom treino: o supino chegou ao topo da faixa em todas as séries.',
  exercicios: [
    { nome: 'Supino Inclinado com Halteres', acao: 'subir', motivo: '3×8 com RIR 1: suba 2 kg por halter.' },
    { nome: 'Puxada Alta Pronada', acao: 'manter', motivo: 'Faltam 1 e 2 repetições nas duas últimas séries.' },
  ],
  alertas: [],
}

/** Modelo simulado: devolve as respostas na ordem e guarda o que recebeu. */
export function modeloSimulado(...respostas: unknown[]) {
  const chamadas: { modelo: string; entrada: Record<string, unknown> }[] = []
  const ai: ModeloIA = {
    async run(modelo, entrada) {
      chamadas.push({ modelo, entrada })
      const r = respostas[Math.min(chamadas.length - 1, respostas.length - 1)]
      if (r instanceof Error) throw r
      return r
    },
  }
  return { ai, chamadas }
}

/** Armazém em memória, como o do Durable Object. */
export function armazemEmMemoria(): Armazem {
  const m = new Map<string, unknown>()
  return {
    async get<T>(k: string) {
      return m.get(k) as T | undefined
    },
    async put<T>(k: string, v: T) {
      m.set(k, v)
    },
  }
}

export const TOKEN = 'token-de-teste-com-tamanho-suficiente-1234567890'

export function ambiente(ai: ModeloIA, extras: Partial<Ambiente> = {}): Ambiente {
  const armazem = armazemEmMemoria()
  return {
    AI: ai,
    COACH_TOKEN: TOKEN,
    MODELO: '@cf/openai/gpt-oss-120b',
    LIMITE: {
      idFromName: (nome) => nome,
      get: () => ({ consumir: (dia, limite) => consumir(armazem, dia, limite), devolver: (dia) => devolver(armazem, dia) }),
    },
    ...extras,
  }
}

export function pedido(
  corpo: unknown,
  { token = TOKEN, origem, metodo = 'POST', caminho = '/v1/analise', tipo = 'application/json' }: {
    token?: string | null
    origem?: string
    metodo?: string
    caminho?: string
    tipo?: string
  } = {},
): Request {
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (origem) headers.set('Origin', origem)
  if (tipo) headers.set('Content-Type', tipo)
  const temCorpo = metodo !== 'GET' && metodo !== 'OPTIONS'
  return new Request(`https://gymcoach.exemplo.workers.dev${caminho}`, {
    method: metodo,
    headers,
    body: temCorpo ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined,
  })
}
