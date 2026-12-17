/**
 * Números e endereços fixos do Coach. Ficam no código (e não em variáveis da Cloudflare)
 * para que uma configuração errada no painel não abra a API para outros sites.
 */

/** Único site que pode chamar a API pelo navegador (o GymApp). */
export const ORIGEM_PERMITIDA = 'https://jlpontes.github.io'

/** Modelo usado se a variável MODELO não estiver definida no wrangler.jsonc. */
export const MODELO_PADRAO = '@cf/openai/gpt-oss-120b'

/** Análises por dia (dia de Brasília). Protege a conta contra uso por engano ou token vazado. */
export const LIMITE_DIARIO = 20

/** Tamanho máximo do texto dos treinos, em caracteres (6 treinos do GymApp têm ~3 mil). */
export const MAX_CONTEXTO = 20_000

/** Tamanho máximo do corpo da requisição, em bytes. */
export const MAX_CORPO = 64 * 1024

/** Tentativas quando o modelo devolve algo fora do formato. */
export const TENTATIVAS = 2

/** Limite de tokens de saída (inclui o "raciocínio" do modelo). */
export const MAX_TOKENS_SAIDA = 4000

/** Temperatura baixa: respostas parecidas para treinos parecidos. */
export const TEMPERATURA = 0.2
