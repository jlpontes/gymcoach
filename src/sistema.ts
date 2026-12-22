/**
 * Prompt de sistema + base de conhecimento, embutidos no Worker no deploy.
 * Ao criar um arquivo novo em conhecimento/, importe-o aqui (um teste confere).
 */
import prompt from '../prompt/sistema.md'
import comum from '../prompt/comum.md'
import promptCorpo from '../prompt/corpo.md'
import promptExercicio from '../prompt/exercicio.md'
import promptPeriodo from '../prompt/periodo.md'
import regrasDoDono from '../conhecimento/00-regras-do-dono.md'
import clusterSets from '../conhecimento/cluster-sets.md'
import composicaoCorporal from '../conhecimento/composicao-corporal.md'
import dorELesao from '../conhecimento/dor-e-lesao.md'
import myoReps from '../conhecimento/myo-reps.md'
import progressaoDupla from '../conhecimento/progressao-dupla.md'
import rir from '../conhecimento/rir.md'
import superseries from '../conhecimento/superseries.md'
import testosterona from '../conhecimento/testosterona.md'
import voltaDePausa from '../conhecimento/volta-de-pausa.md'
import volumeSemanal from '../conhecimento/volume-semanal.md'
import { juntarPrompt, montarSistema, type Arquivo } from './montar.ts'
import type { Tipo } from './tipos.ts'

export const CONHECIMENTO: Arquivo[] = [
  { nome: '00-regras-do-dono.md', texto: regrasDoDono },
  { nome: 'cluster-sets.md', texto: clusterSets },
  { nome: 'composicao-corporal.md', texto: composicaoCorporal },
  { nome: 'dor-e-lesao.md', texto: dorELesao },
  { nome: 'myo-reps.md', texto: myoReps },
  { nome: 'progressao-dupla.md', texto: progressaoDupla },
  { nome: 'rir.md', texto: rir },
  { nome: 'superseries.md', texto: superseries },
  { nome: 'testosterona.md', texto: testosterona },
  { nome: 'volta-de-pausa.md', texto: voltaDePausa },
  { nome: 'volume-semanal.md', texto: volumeSemanal },
]

/**
 * Prompt de cada tipo de análise. O de treino é o prompt/sistema.md inteiro, como sempre foi;
 * os tipos novos juntam prompt/comum.md com a parte deles.
 */
export const PROMPTS: Record<Tipo, string> = {
  treino: prompt,
  exercicio: juntarPrompt(comum, promptExercicio),
  periodo: juntarPrompt(comum, promptPeriodo),
  corpo: juntarPrompt(comum, promptCorpo),
}

/** Prompt da análise de treino com toda a base dela (referência e testes). */
export const SISTEMA = montarSistema(prompt, CONHECIMENTO)

/** Prompt do tipo com só a parte da base que interessa a este texto (o que o Worker manda ao modelo). */
export const sistemaPara = (contexto: string, tipo: Tipo = 'treino') => montarSistema(PROMPTS[tipo], CONHECIMENTO, contexto, tipo)
