import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Acao, Analise } from '../src/tipos.ts'
import { normalizar, propoeRebaixarRecorde, textosDaAnalise } from '../src/validacao.ts'

/** O que um caso exige da resposta (bloco "Conferência automática" do arquivo .md). */
export interface Checagens {
  /** Para cada exercício, as ações aceitas. "ausente" = pode ficar fora da resposta. */
  exercicios?: Record<string, (Acao | 'ausente')[]>
  /** Nenhum exercício pode receber "subir". */
  nenhum_subir?: boolean
  /** Cada expressão precisa aparecer em pelo menos um alerta (sem acento, minúsculas). */
  alertas?: { contem?: string[] }
}

export interface Caso {
  id: string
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
  return { id, titulo, conclusao, contexto, checagens: JSON.parse(json) as Checagens }
}

export function lerCasos(pasta = PASTA_CASOS): Caso[] {
  return readdirSync(pasta)
    .filter((n) => /^\d+.*\.md$/.test(n))
    .sort()
    .map((n) => lerCaso(join(pasta, n)))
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
  for (const ex of exerciciosDeHoje(caso.contexto)) {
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
  for (const expr of c.alertas?.contem ?? []) {
    const re = new RegExp(normalizar(expr))
    if (!a.alertas.some((al) => re.test(normalizar(al)))) {
      falhas.push({ checagem: 'alertas', detalhe: `nenhum alerta fala de /${expr}/ (alertas: ${JSON.stringify(a.alertas)})` })
    }
  }
  return falhas
}
