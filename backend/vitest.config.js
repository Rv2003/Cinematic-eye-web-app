import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: [
        'middleware/**/*.js',
        'controller/**/*.js',
        'models/**/*.js'
      ],
      exclude: [
        'node_modules/**',
        'config/**',
        'scripts/**'
      ]
    }
  }
});
