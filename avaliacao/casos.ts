import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TIPOS, type Acao, type Analise, type Tipo } from '../src/tipos.ts'
import { normalizar, propoeRebaixarRecorde, textosDaAnalise } from '../src/validacao.ts'

/** O que um caso exige da resposta (bloco "Conferência automática" do arquivo .md). */
export interface Checagens {
  /** Para cada exercício, as ações aceitas. "ausente" = pode ficar fora da resposta. */
  exercicios?: Record<string, (Acao | 'ausente')[]>
  /** Nenhum exercício pode receber "subir". */
  nenhum_subir?: boolean
  /** Nenhum exercício pode receber "reduzir". */
  nenhum_reduzir?: boolean
  /** Cada expressão precisa aparecer em pelo menos um alerta (sem acento, minúsculas). */
  alertas?: { contem?: string[] }
  /** Cada expressão precisa aparecer no resumo (sem acento, minúsculas). */
  resumo?: { contem?: string[] }
  /** Cada expressão precisa aparecer em algum texto da resposta: resumo, motivos ou alertas. */
  texto?: { contem?: string[] }
  /** No máximo esta quantidade de itens em "exercicios" (ex.: 1 na análise de exercício, 0 na do corpo). */
  max_exercicios?: number
  /**
   * Nenhuma destas expressões pode aparecer em nenhum texto da resposta (resumo, motivos, alertas).
   * Frase com negação não conta ("não é regressão", "nenhum exercício estagnado").
   */
  nao_contem?: string[]
}

export interface Caso {
  id: string
  /** Qual análise o caso testa (linha "**Tipo de análise:** `exercicio`"; sem a linha = treino) */
  tipo: Tipo
  titulo: string
  conclusao: string
  contexto: string
  checagens: Checagens
}

export const PASTA_CASOS = join(import.meta.dirname, 'casos')

export function lerCaso(arquivo: string): Caso {
  const md = readFileSync(arquivo, 'utf8')
  const id = arquivo.split('/').at(-1)!.replace(/\.md$/, '')
  const titulo = /^# \d+ — (.+)$/m.exec(md)?.[1] ?? id
  const conclusao = /\*\*O que um bom treinador concluiria:\*\* (.+)$/m.exec(md)?.[1] ?? ''
  const contexto = /```text\n([\s\S]*?)\n```/.exec(md)?.[1]
  const json = /## Conferência automática[\s\S]*?```json\n([\s\S]*?)\n```/.exec(md)?.[1]
  if (!contexto || !json) throw new Error(`${id}: falta o bloco de contexto ou de conferência`)
  const tipo = (/^\*\*Tipo de análise:\*\* `(\w+)`/m.exec(md)?.[1] ?? 'treino') as Tipo
  if (!TIPOS.includes(tipo)) throw new Error(`${id}: tipo de análise desconhecido "${tipo}"`)
  return { id, tipo, titulo, conclusao, contexto, checagens: JSON.parse(json) as Checagens }
}

export function lerCasos(pasta = PASTA_CASOS): Caso[] {
  return readdirSync(pasta)
    .filter((n) => /^\d+.*\.md$/.test(n))
    .sort()
    .map((n) => lerCaso(join(pasta, n)))
}

/**
 * Casos escolhidos na linha de comando: `--caso 03` ou `--caso 14,15` (começo do nome) e
 * `--tipo exercicio,corpo`. Os dois juntos: o caso precisa passar nos dois filtros.
 */
export function filtrarCasos(casos: Caso[], caso?: string, tipo?: string): Caso[] {
  const lista = (v?: string) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : [])
  const ids = lista(caso)
  const tipos = lista(tipo)
  const desconhecido = tipos.find((t) => !(TIPOS as readonly string[]).includes(t))
  if (desconhecido) throw new Error(`tipo desconhecido "${desconhecido}" (use: ${TIPOS.join(', ')})`)
  return casos.filter((c) => (!ids.length || ids.some((i) => c.id.startsWith(i))) && (!tipos.length || tipos.includes(c.tipo)))
}

/** Exercícios feitos no "Treino de hoje" (isometria pode ficar de fora da resposta). */
export function exerciciosDeHoje(contexto: string): { nome: string; isometria: boolean }[] {
  const hoje = /# Treino de hoje\n([\s\S]*?)(?:\n# |$)/.exec(contexto)?.[1] ?? ''
  return hoje
    .split('\n')
    .filter((l) => l.startsWith('- ') && !l.includes(': não feito'))
    .map((l) => {
      // "- [Supersérie A] Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): ..." → nome e prescrição
      const m = /^- (?:\[Supersérie [A-Z]\] )?(.*?) \((\d+× [^:]*)\): /.exec(l)
      return { nome: m?.[1] ?? l, isometria: /^\d+× \d+s$/.test(m?.[2] ?? '') }
    })
}

const NEGACAO = /\b(nao|nunca|jamais|nem|sem|nenhum\w*)\b/

export interface Falha {
  checagem: string
  detalhe: string
}

/** Confere uma análise contra o caso. Lista vazia = passou. */
export function conferir(caso: Caso, a: Analise): Falha[] {
  const falhas: Falha[] = []
  const porNome = new Map(a.exercicios.map((e) => [normalizar(e.nome), e]))

  // Regras que valem para todos os casos
  for (const texto of textosDaAnalise(a)) {
    if (propoeRebaixarRecorde(texto)) falhas.push({ checagem: 'recorde', detalhe: `propõe mexer no recorde: "${texto}"` })
  }
  // Cobertura (todos os exercícios de hoje) só vale para a análise de treino
  for (const ex of caso.tipo === 'treino' ? exerciciosDeHoje(caso.contexto) : []) {
    if (!ex.isometria && !porNome.has(normalizar(ex.nome))) {
      falhas.push({ checagem: 'cobertura', detalhe: `faltou o exercício "${ex.nome}"` })
    }
  }

  const c = caso.checagens
  for (const [nome, aceitas] of Object.entries(c.exercicios ?? {})) {
    const e = porNome.get(normalizar(nome))
    const obtida = e?.acao ?? 'ausente'
    if (!aceitas.includes(obtida)) {
      falhas.push({ checagem: 'acao', detalhe: `${nome}: esperado ${aceitas.join(' ou ')}, veio ${obtida}${e ? ` ("${e.motivo}")` : ''}` })
    }
  }
  if (c.nenhum_subir) {
    for (const e of a.exercicios.filter((x) => x.acao === 'subir')) {
      falhas.push({ checagem: 'nenhum_subir', detalhe: `${e.nome} recebeu "subir" ("${e.motivo}")` })
    }
  }
  if (c.nenhum_reduzir) {
    for (const e of a.exercicios.filter((x) => x.acao === 'reduzir')) {
      falhas.push({ checagem: 'nenhum_reduzir', detalhe: `${e.nome} recebeu "reduzir" ("${e.motivo}")` })
    }
  }
  for (const expr of c.alertas?.contem ?? []) {
    const re = new RegExp(normalizar(expr))
    if (!a.alertas.some((al) => re.test(normalizar(al)))) {
      falhas.push({ checagem: 'alertas', detalhe: `nenhum alerta fala de /${expr}/ (alertas: ${JSON.stringify(a.alertas)})` })
    }
  }
  for (const expr of c.resumo?.contem ?? []) {
    if (!new RegExp(normalizar(expr)).test(normalizar(a.resumo))) {
      falhas.push({ checagem: 'resumo', detalhe: `o resumo não fala de /${expr}/ ("${a.resumo}")` })
    }
  }
  for (const expr of c.texto?.contem ?? []) {
    const re = new RegExp(normalizar(expr))
    if (!textosDaAnalise(a).some((t) => re.test(normalizar(t)))) {
      falhas.push({ checagem: 'texto', detalhe: `nenhum texto da resposta fala de /${expr}/` })
    }
  }
  if (c.max_exercicios !== undefined && a.exercicios.length > c.max_exercicios) {
    falhas.push({ checagem: 'max_exercicios', detalhe: `esperado no máximo ${c.max_exercicios}, vieram ${a.exercicios.length}` })
  }
  const frases = textosDaAnalise(a).flatMap((t) => normalizar(t).split(/[.!?\n;]+/))
  for (const expr of c.nao_contem ?? []) {
    const re = new RegExp(normalizar(expr))
    const achado = frases.find((f) => re.test(f) && !NEGACAO.test(f))
    if (achado) falhas.push({ checagem: 'nao_contem', detalhe: `/${expr}/ apareceu em "${achado.trim()}"` })
  }
  return falhas
}
