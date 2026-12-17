import { ACOES, type Acao } from './tipos.ts'

/**
 * "Fatos calculados pelo app": a seção que o GymApp põe no texto (src/domain/coachFacts.ts lá).
 * Cada exercício vem numa linha assim:
 *   - Supino Inclinado com Halteres | permitido: subir, manter | app: subir para 24 kg (...) | observações
 * As ações permitidas são contas do app (regra de progressão, dor, lesão, volta de pausa):
 * o Coach não pode escolher outra. Texto sem essa seção (versão antiga do app) não tem restrição.
 */
export interface FatoDeExercicio {
  nome: string
  /** A primeira é a mais próxima da decisão do app */
  permitidas: Acao[]
  /** Decisão do motor de carga do app, em texto ("subir para 24 kg (Bateu a meta...)") */
  app: string
  observacoes: string
}

export const SECAO_DE_FATOS = '# Fatos calculados pelo app'

const LINHA = /^- (.+?) \| permitido: ([a-z, ]+?) \| app: ([^|\n]+?)(?: \| ([^\n]*))?$/gm

export function temFatos(contexto: string): boolean {
  return contexto.includes(SECAO_DE_FATOS)
}

export function fatosDoContexto(contexto: string): FatoDeExercicio[] {
  if (!temFatos(contexto)) return []
  const out: FatoDeExercicio[] = []
  for (const m of contexto.matchAll(LINHA)) {
    const permitidas = m[2]!
      .split(',')
      .map((a) => a.trim())
      .filter((a): a is Acao => (ACOES as readonly string[]).includes(a))
    if (permitidas.length) out.push({ nome: m[1]!.trim(), permitidas, app: m[3]!.trim(), observacoes: (m[4] ?? '').trim() })
  }
  return out
}

/** Motivo do ajuste quando o modelo escolheu uma ação que o app não permite. */
export function motivoDoAjuste(fato: FatoDeExercicio, escolhida: Acao): string {
  const razao =
    fato.observacoes
      .split(';')
      .map((o) => o.trim())
      .find((o) => /^dor:|^primeiro treino depois|^estagnado/.test(o)) ?? `decisão do app: ${fato.app}`
  return `Ajustado pelas regras do app (o modelo sugeriu "${escolhida}"): ${razao}.`
}
