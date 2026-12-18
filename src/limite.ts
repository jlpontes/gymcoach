/**
 * Limite de análises por dia. O contador fica num Durable Object (src/index.ts), que atende
 * um pedido de cada vez: duas chamadas ao mesmo tempo nunca passam do limite.
 * A lógica está aqui, separada, para ser testada sem a Cloudflare.
 */

/** Brasília está em UTC−3 o ano todo (o horário de verão acabou em 2019). */
const FUSO_MS = -3 * 60 * 60 * 1000
const DIA_MS = 24 * 60 * 60 * 1000

/** "2026-12-17": o dia em Brasília para o instante dado. */
export function diaEmBrasilia(agora: number): string {
  return new Date(agora + FUSO_MS).toISOString().slice(0, 10)
}

/** Segundos até a meia-noite de Brasília (quando o limite volta). */
export function segundosAteVirarODia(agora: number): number {
  const local = agora + FUSO_MS
  return Math.ceil((DIA_MS - (((local % DIA_MS) + DIA_MS) % DIA_MS)) / 1000)
}

/**
 * Quando tentar de novo depois que a cota grátis do Workers AI acaba (`Retry-After`, em segundos).
 * A cota NÃO volta num horário fixo: medido em 17–18/12/2026, ela continuou esgotada da meia-noite UTC
 * até 24 h depois do gasto (a Cloudflare conta as últimas 24 horas). Por isso: tentar de novo em 1 hora.
 */
export const SEGUNDOS_PARA_TENTAR_DE_NOVO_COTA = 3600

export interface Armazem {
  get<T>(chave: string): Promise<T | undefined>
  put<T>(chave: string, valor: T): Promise<void>
}

export interface Consumo {
  permitido: boolean
  usadas: number
  limite: number
}

/** Conta uma análise no dia. Se o dia mudou, recomeça do zero. */
export async function consumir(armazem: Armazem, dia: string, limite: number): Promise<Consumo> {
  const salvo = await armazem.get<{ dia: string; usadas: number }>('contagem')
  const usadas = salvo?.dia === dia ? salvo.usadas : 0
  if (usadas >= limite) return { permitido: false, usadas, limite }
  await armazem.put('contagem', { dia, usadas: usadas + 1 })
  return { permitido: true, usadas: usadas + 1, limite }
}

/** Devolve uma análise que falhou: o limite conta só as que deram certo. */
export async function devolver(armazem: Armazem, dia: string): Promise<void> {
  const salvo = await armazem.get<{ dia: string; usadas: number }>('contagem')
  if (salvo?.dia !== dia || salvo.usadas <= 0) return
  await armazem.put('contagem', { dia, usadas: salvo.usadas - 1 })
}
