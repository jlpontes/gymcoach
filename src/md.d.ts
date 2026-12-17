// Arquivos .md importados como texto (no deploy: regra "Text" do wrangler.jsonc; nos testes: vitest.config.ts)
declare module '*.md' {
  const texto: string
  export default texto
}
