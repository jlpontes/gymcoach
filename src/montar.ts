import type { Tipo } from './tipos.ts'

/** Um arquivo da base de conhecimento (conhecimento/*.md). */
export interface Arquivo {
  nome: string
  texto: string
}

/**
 * Arquivos que só entram quando o texto dos treinos tem o assunto (economiza tokens e neurônios).
 * Os demais entram sempre. Texto sem os fatos do app (versão antiga): entra tudo.
 */
const SO_QUANDO: Record<string, RegExp> = {
  'cluster-sets.md': /blocos\)/,
  'myo-reps.md': /\bativ \d/,
  'superseries.md': /\[Supersérie [A-Z]\]/,
  'volta-de-pausa.md': /^- (Pausa|Volta de pausa|Modo retorno)|dias parado|voltando de pausa/m,
  'dor-e-lesao.md': /\b(dor|dores|les[aã]o|pontada|machuc\w*|machuqu\w*)\b/i,
}

/**
 * Base de cada análise nova (só esses arquivos podem entrar; os de SO_QUANDO, só com o assunto no texto).
 * A análise de treino continua levando toda a base de antes: nenhum arquivo daqui de baixo que seja
 * exclusivo dos tipos novos entra nela (EXCLUSIVOS_DOS_TIPOS_NOVOS), para o prompt dela ficar igual.
 */
const BASE_DO_TIPO: Record<Exclude<Tipo, 'treino'>, readonly string[]> = {
  exercicio: [
    '00-regras-do-dono.md',
    'progressao-dupla.md',
    'rir.md',
    'cluster-sets.md',
    'myo-reps.md',
    'superseries.md',
    'volta-de-pausa.md',
    'dor-e-lesao.md',
  ],
  periodo: ['00-regras-do-dono.md', 'volume-semanal.md', 'testosterona.md', 'volta-de-pausa.md', 'dor-e-lesao.md'],
  corpo: ['composicao-corporal.md', 'testosterona.md', 'volta-de-pausa.md', 'dor-e-lesao.md'],
}

/** Arquivos que existem só para os tipos novos: nunca entram na análise de treino. */
export const EXCLUSIVOS_DOS_TIPOS_NOVOS: ReadonlySet<string> = new Set(['composicao-corporal.md'])

export function arquivosRelevantes(conhecimento: Arquivo[], contexto: string | undefined, tipo: Tipo = 'treino'): Arquivo[] {
  if (tipo === 'treino') {
    const base = conhecimento.filter((a) => !EXCLUSIVOS_DOS_TIPOS_NOVOS.has(a.nome))
    if (contexto === undefined || !contexto.includes('# Fatos calculados pelo app')) return base
    return base.filter((a) => !(a.nome in SO_QUANDO) || SO_QUANDO[a.nome]!.test(contexto))
  }
  const doTipo = BASE_DO_TIPO[tipo]
  return conhecimento.filter(
    (a) => doTipo.includes(a.nome) && (contexto === undefined || !(a.nome in SO_QUANDO) || SO_QUANDO[a.nome]!.test(contexto)),
  )
}

/** Prompt de um tipo novo: a parte comum (prompt/comum.md) seguida da parte do tipo (prompt/<tipo>.md). */
export function juntarPrompt(comum: string, parteDoTipo: string): string {
  return `${comum.trim()}\n\n${parteDoTipo.trim()}`
}

/**
 * Junta o prompt de sistema com a base de conhecimento, em ordem alfabética de arquivo.
 * Com `contexto`, só os arquivos que interessam a esses treinos (arquivosRelevantes).
 * Usado pelo Worker (arquivos embutidos no deploy) e pela avaliação (arquivos lidos do disco),
 * para os dois mandarem exatamente o mesmo texto ao modelo.
 */
export function montarSistema(prompt: string, conhecimento: Arquivo[], contexto?: string, tipo: Tipo = 'treino'): string {
  const partes = arquivosRelevantes(conhecimento, contexto, tipo)
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((a) => `<!-- ${a.nome} -->\n${a.texto.trim()}`)
  return [prompt.trim(), '', '# Base de conhecimento', '', ...partes].join('\n\n')
}
