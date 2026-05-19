import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-jwt-secret-64chars-for-testing-only-do-not-use-in-production-x',
      ADMIN_PASSWORD: 'TestAdmin123!',
      ADMIN_EMAIL: 'admin@test.local',
    },
  },
})
