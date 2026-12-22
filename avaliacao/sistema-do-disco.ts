import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { juntarPrompt, montarSistema } from '../src/montar.ts'
import type { Tipo } from '../src/tipos.ts'

const RAIZ = join(import.meta.dirname, '..')

const ler = (arquivo: string) => readFileSync(join(RAIZ, 'prompt', arquivo), 'utf8')

/** O prompt de cada tipo, lido do disco, montado do mesmo jeito que src/sistema.ts. */
export function promptDoDisco(tipo: Tipo = 'treino'): string {
  return tipo === 'treino' ? ler('sistema.md') : juntarPrompt(ler('comum.md'), ler(`${tipo}.md`))
}

/** O mesmo prompt de sistema do Worker, lido do disco (para a avaliação e os testes). Com `contexto`, só a base relevante. */
export function sistemaDoDisco(contexto?: string, tipo: Tipo = 'treino'): string {
  return montarSistema(promptDoDisco(tipo), arquivosDeConhecimento(), contexto, tipo)
}

export function arquivosDeConhecimento() {
  const pasta = join(RAIZ, 'conhecimento')
  return readdirSync(pasta)
    .filter((n) => n.endsWith('.md'))
    .map((nome) => ({ nome, texto: readFileSync(join(pasta, nome), 'utf8') }))
}
