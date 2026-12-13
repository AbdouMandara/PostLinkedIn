import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// RTL ne peut pas s'auto-nettoyer sans les globales Vitest.
afterEach(() => {
  cleanup()
})
