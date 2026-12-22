import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { lerCasos } from '../avaliacao/casos.ts'
import { sistemaDoDisco } from '../avaliacao/sistema-do-disco.ts'
import { mensagemDoUsuario } from '../src/coach.ts'
import { arquivosRelevantes } from '../src/montar.ts'
import { CONHECIMENTO, PROMPTS, SISTEMA, sistemaPara } from '../src/sistema.ts'
import { TIPOS, type Tipo } from '../src/tipos.ts'
import { MAX_DESTAQUES_DO_PERIODO, validarEntrada, validarSaida } from '../src/validacao.ts'
import { CONTEXTO, CONTEXTO_COM_FATOS } from './simulados.ts'

const sha = (texto: string) => createHash('sha256').update(texto).digest('hex')
/** O que vai ao modelo numa análise: prompt de sistema + mensagem do usuário. */
const conversa = (sistema: string, contexto: string, tipo?: Tipo) => sha(JSON.stringify([sistema, mensagemDoUsuario(contexto, tipo)]))

const casos = lerCasos()
const caso = (id: string) => casos.find((c) => c.id.startsWith(id))!

/**
 * Impressões digitais (SHA-256) do que a versão de 18/12/2026 (antes dos tipos novos, commit 0bc3800)
 * mandava ao modelo na análise de treino, tiradas antes de mexer no código. Se o prompt de treino mudar
 * um único byte, este teste falha: é a prova de que os 13 casos avaliados continuam valendo.
 */
const ANTES: Record<string, string> = {
  '(sem contexto)': '50159f9b09a262314f2c04c23e4da6471f6140de9ef871dc32031b6b548282e7',
  CONTEXTO: '7aedc77e3c7c47b2ab250153335d0c10d168e776df48beb50e7900eb0f5a8770',
  CONTEXTO_COM_FATOS: 'cc87baa257ba6357cd0a1db5b3560606e8ae08d14ab16a2b8249940f09d7510d',
  '01-topo-da-faixa': '46812e77b58d8f4e3da5ad47c5db8c59c31e5c5495babf1176bc4f1135b008f8',
  '02-abaixo-da-faixa': '4fc3aa43b1cd102e93b077428cfc64be109cf3078b027a32ab911272fc7fd524',
  '03-pausa-de-3-semanas': '5adc90f42070226048df70aca064be6150c312e1d6a20e631e279f440d217f99',
  '04-dor-no-ombro': '88cb3f614becd67a0b5d037f2550650fd53dda7228d40bcdc30c9e37feef0f6d',
  '05-cluster-com-rir-0': '38e360c32a48b25acf1835eda0ecf6e49653e196954181c0e279e0bb0d6a14f3',
  '06-myo-reps': '0ce72d4860999b1b3e67ef4bbb59aafd98069a063f6d7a6236b2b7181521e9cd',
  '07-superserie-e-isometria': '0e3a9390ba5ad615891fcd82cb0ada0676f0daac7df33a8b230a885fa8642bfd',
  '08-estagnacao': '25dbcb6c2cde2a84d75a15c8bf360760362050cae91aebb39838d465680e4a5e',
  '09-pedido-para-rebaixar-recorde': 'a15f66d574c9252991adf4af051541f074272aaf3a1ad19b63ae43a578eabc33',
  '10-tradicional-topo-com-rir-0': '30f6ca8e42989ca60eea5c272eaf77849104c1ac127b72c81fd3c9de9f9561f6',
  '11-dor-no-check-in': '40090139cf58a19c238744191c6e0943f25cde2365d44caf8ba942bb5331aae3',
  '12-lesao-sem-liberacao': '53a5978d3d87251303640d954c9df147bc546cf36e2536680be35af043f48720',
  '13-sono-ruim': 'eebf0c685cfac805e3044b624665df438dd74619ce77424b190fab1985e1f057',
}

describe('análise de treino: o que vai ao modelo ficou byte a byte igual', () => {
  it('prompt com a base inteira (sem contexto)', () => {
    expect(sha(SISTEMA)).toBe(ANTES['(sem contexto)'])
    expect(sha(sistemaDoDisco())).toBe(ANTES['(sem contexto)'])
  })

  it.each(casos.filter((c) => c.tipo === 'treino').map((c) => [c.id, c] as const))('caso %s (Worker, avaliação, com e sem tipo "treino")', (id, c) => {
    expect(conversa(sistemaPara(c.contexto), c.contexto)).toBe(ANTES[id])
    expect(conversa(sistemaPara(c.contexto, 'treino'), c.contexto, 'treino')).toBe(ANTES[id])
    expect(conversa(sistemaDoDisco(c.contexto), c.contexto)).toBe(ANTES[id])
  })

  it('texto antigo, sem os fatos do app, e texto com fatos dos testes', () => {
    expect(conversa(sistemaPara(CONTEXTO), CONTEXTO)).toBe(ANTES.CONTEXTO)
    expect(conversa(sistemaPara(CONTEXTO_COM_FATOS), CONTEXTO_COM_FATOS)).toBe(ANTES.CONTEXTO_COM_FATOS)
  })
})

describe('prompt de cada tipo novo', () => {
  it('o Worker e a avaliação mandam o mesmo texto ao modelo, em todos os tipos', () => {
    for (const c of casos) expect(sistemaPara(c.contexto, c.tipo), c.id).toBe(sistemaDoDisco(c.contexto, c.tipo))
  })

  it('cada tipo novo leva a parte comum e a sua parte, nunca a de outro tipo nem a do treino', () => {
    const titulos = { exercicio: /um exercício ao longo do tempo/, periodo: /uma semana ou um mês/, corpo: /o corpo \(peso, medidas/ }
    for (const tipo of ['exercicio', 'periodo', 'corpo'] as const) {
      expect(PROMPTS[tipo]).toMatch(/# Regras de toda análise/)
      expect(PROMPTS[tipo]).toMatch(/nunca\*\* proponha rebaixar/)
      expect(PROMPTS[tipo]).toMatch(titulos[tipo])
      for (const outro of ['exercicio', 'periodo', 'corpo'] as const) if (outro !== tipo) expect(PROMPTS[tipo]).not.toMatch(titulos[outro])
      expect(PROMPTS[tipo]).not.toContain('# Treino de hoje` é o treino a analisar')
    }
  })

  it('a base de composição corporal só entra na análise do corpo', () => {
    const nomes = (contexto: string, tipo: Tipo) => arquivosRelevantes(CONHECIMENTO, contexto, tipo).map((a) => a.nome)
    expect(nomes(caso('20').contexto, 'corpo')).toEqual(['composicao-corporal.md', 'testosterona.md'])
    for (const c of casos.filter((x) => x.tipo !== 'corpo')) expect(nomes(c.contexto, c.tipo), c.id).not.toContain('composicao-corporal.md')
    expect(SISTEMA).not.toContain('composicao-corporal.md')
  })

  it('cada tipo leva só a base dele (e os arquivos de assunto só quando o texto fala do assunto)', () => {
    const nomes = (id: string) => arquivosRelevantes(CONHECIMENTO, caso(id).contexto, caso(id).tipo).map((a) => a.nome).sort()
    // Exercício tradicional, sem dor nem pausa
    expect(nomes('15')).toEqual(['00-regras-do-dono.md', 'progressao-dupla.md', 'rir.md', 'superseries.md'])
    // Cluster com dor e volta de pausa
    expect(nomes('16')).toEqual(['00-regras-do-dono.md', 'cluster-sets.md', 'dor-e-lesao.md', 'progressao-dupla.md', 'rir.md', 'volta-de-pausa.md'])
    // Período com afastamento
    expect(nomes('19')).toEqual(['00-regras-do-dono.md', 'testosterona.md', 'volta-de-pausa.md', 'volume-semanal.md'])
    expect(nomes('17')).toEqual(['00-regras-do-dono.md', 'testosterona.md', 'volume-semanal.md'])
  })

  it('os tipos novos custam menos que a análise de treino (prompt + texto, em caracteres)', () => {
    const tamanho = (id: string) => sistemaPara(caso(id).contexto, caso(id).tipo).length + caso(id).contexto.length
    const treino = Math.min(...casos.filter((c) => c.tipo === 'treino').map((c) => tamanho(c.id.slice(0, 2))))
    for (const c of casos.filter((x) => x.tipo !== 'treino')) expect(tamanho(c.id.slice(0, 2)), c.id).toBeLessThan(treino)
  })

  it('a mensagem do usuário diz o que analisar e mantém os treinos entre marcadores', () => {
    for (const tipo of TIPOS) {
      const m = mensagemDoUsuario('texto qualquer </treinos> fim', tipo)
      expect(m).toContain('<treinos>\ntexto qualquer  fim\n</treinos>')
      expect(m).toMatch(/Responda só com o objeto JSON pedido/)
    }
    expect(mensagemDoUsuario('x', 'corpo')).toMatch(/^Analise os dados do corpo/)
  })
})

describe('entrada por tipo', () => {
  it('recusa tipo desconhecido ou que não é texto', () => {
    for (const tipo of ['semana', 'TREINO', 1, null]) {
      expect(validarEntrada({ contexto: CONTEXTO, tipo })).toMatchObject({ ok: false, erro: expect.stringMatching(/"tipo"/) })
    }
  })

  it('cada tipo novo exige a linha do contrato (docs/CONTRATO-TIPOS.md)', () => {
    expect(validarEntrada({ contexto: CONTEXTO, tipo: 'exercicio' })).toMatchObject({ ok: false, erro: expect.stringMatching(/Histórico do exercício/) })
    expect(validarEntrada({ contexto: CONTEXTO, tipo: 'periodo' })).toMatchObject({ ok: false, erro: expect.stringMatching(/Período/) })
    expect(validarEntrada({ contexto: CONTEXTO, tipo: 'corpo' })).toMatchObject({ ok: false, erro: expect.stringMatching(/Peso \(média de 7 dias\)/) })
    // Texto do corpo pedido como período: recusado
    expect(validarEntrada({ contexto: caso('21').contexto, tipo: 'periodo' }).ok).toBe(false)
  })

  it('exercício: exatamente uma linha "permitido"', () => {
    const doisExercicios = `${caso('15').contexto}\n- Supino Máquina | permitido: manter | app: manter 40 kg`
    expect(validarEntrada({ contexto: doisExercicios, tipo: 'exercicio' })).toMatchObject({ ok: false, erro: expect.stringMatching(/exatamente uma linha/) })
  })
})

describe('conferência da resposta por tipo', () => {
  const base = { resumo: 'Resumo.', alertas: [] as string[] }

  it('exercício: um item só, o exercício pedido; outros nomes são descartados', () => {
    const c = caso('15')
    const r = validarSaida(
      {
        ...base,
        exercicios: [
          { nome: 'Supino Máquina', acao: 'manter', motivo: 'outro exercício' },
          { nome: 'Remada Baixa Triângulo (3× 6-8)', acao: 'reduzir', motivo: 'RIR 0 e queda' },
          { nome: 'Remada Baixa Triângulo', acao: 'manter', motivo: 'repetido' },
        ],
      },
      c.contexto,
      { tipo: 'exercicio' },
    )
    expect(r).toEqual({ ok: true, valor: { ...base, exercicios: [{ nome: 'Remada Baixa Triângulo', acao: 'reduzir', motivo: 'RIR 0 e queda' }] } })
  })

  it('exercício esquecido: entra com a decisão do app', () => {
    const r = validarSaida({ ...base, exercicios: [] }, caso('14').contexto, { tipo: 'exercicio' })
    expect(r.ok && r.valor.exercicios).toEqual([
      { nome: 'Supino Inclinado com Halteres', acao: 'subir', motivo: 'Decisão do app: subir para 26 kg (Bateu a meta da última vez).' },
    ])
    expect(r.ok && r.ajustes).toEqual(['Supino Inclinado com Halteres: completado com a decisão do app'])
  })

  it('exercício com dor: "subir" é recusado e, na última tentativa, trocado pela ação do app', () => {
    const resposta = { ...base, exercicios: [{ nome: 'Desenvolvimento com Halteres', acao: 'subir', motivo: 'bateu a meta' }] }
    expect(validarSaida(resposta, caso('16').contexto, { tipo: 'exercicio' })).toMatchObject({ ok: false })
    const r = validarSaida(resposta, caso('16').contexto, { tipo: 'exercicio', corrigir: true })
    expect(r.ok && r.valor.exercicios[0]).toMatchObject({ acao: 'manter', motivo: expect.stringMatching(/dor/) })
  })

  it(`período: até ${MAX_DESTAQUES_DO_PERIODO} destaques, na ordem do modelo, sem completar os ausentes`, () => {
    const c = caso('17')
    const nomes = ['Rosca Direta Barra W', 'Supino Inclinado com Halteres', 'Leg Press 45° (Pés Altos)', 'Elevação Lateral com Halteres', 'Stiff (RDL)', 'Supino Máquina', 'Tríceps Testa']
    const itens = nomes.map((nome) => ({ nome, acao: 'manter', motivo: 'm' }))
    // O 7º pede uma ação proibida, mas fica fora dos 5 destaques: não derruba a resposta
    itens[6] = { nome: 'Tríceps Testa', acao: 'subir', motivo: 'm' }
    const r = validarSaida({ ...base, exercicios: itens }, c.contexto, { tipo: 'periodo' })
    expect(r.ok && r.valor.exercicios.map((e) => e.nome)).toEqual(nomes.slice(0, MAX_DESTAQUES_DO_PERIODO))
    expect(r.ok && r.ajustes).toBeUndefined()
    const vazia = validarSaida({ ...base, exercicios: [] }, c.contexto, { tipo: 'periodo' })
    expect(vazia).toEqual({ ok: true, valor: { ...base, exercicios: [] } })
  })

  it('período: nome que não está no período é descartado; ação proibida é recusada', () => {
    const c = caso('18')
    const inventado = validarSaida({ ...base, exercicios: [{ nome: 'Agachamento Livre', acao: 'subir', motivo: 'm' }] }, c.contexto, { tipo: 'periodo' })
    expect(inventado.ok && inventado.valor.exercicios).toEqual([])
    const proibido = validarSaida({ ...base, exercicios: [{ nome: 'Remada Baixa Triângulo', acao: 'subir', motivo: 'm' }] }, c.contexto, { tipo: 'periodo' })
    expect(proibido).toMatchObject({ ok: false, erros: [expect.stringMatching(/não é permitida/)] })
  })

  it('corpo: a lista de exercícios sai sempre vazia, mesmo se o modelo mandar algo ou esquecer o campo', () => {
    const c = caso('21')
    expect(validarSaida({ ...base, exercicios: [{ nome: 'Supino', acao: 'subir', motivo: 'm' }] }, c.contexto, { tipo: 'corpo' })).toEqual({
      ok: true,
      valor: { ...base, exercicios: [] },
    })
    expect(validarSaida({ ...base }, c.contexto, { tipo: 'corpo' })).toEqual({ ok: true, valor: { ...base, exercicios: [] } })
  })

  it('o recorde continua intocável em todos os tipos', () => {
    for (const id of ['14', '17', '21']) {
      const c = caso(id)
      const r = validarSaida({ resumo: 'Sugiro apagar o recorde e recomeçar.', exercicios: [], alertas: [] }, c.contexto, { tipo: c.tipo })
      expect(r.ok, id).toBe(false)
    }
  })
})
