import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// La suite tourne sous le compilateur React (Babel) : sur une machine
// chargée, les `findBy*` dépassent le délai par défaut de 1 s.
configure({ asyncUtilTimeout: 5000 })

// RTL ne peut pas s'auto-nettoyer sans les globales Vitest.
afterEach(() => {
  cleanup()
})
