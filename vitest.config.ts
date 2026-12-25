import { defineConfig } from 'vitest/config'

/**
 * Tests run in plain Node, not jsdom: every browser API in src/lib/audio.ts is
 * guarded behind `typeof window !== 'undefined'`, so the logic under test needs
 * no DOM. Keep it that way — these tests must stay fast enough to run on every save.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
})
