import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    {
      // Mesmo comportamento do deploy: um arquivo .md importado vira o texto dele
      name: 'md-como-texto',
      transform(codigo, id) {
        if (id.endsWith('.md')) return { code: `export default ${JSON.stringify(codigo)}`, map: null }
      },
    },
  ],
  test: {
    include: ['test/**/*.test.ts'],
  },
})
