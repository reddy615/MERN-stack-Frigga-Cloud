import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'

export function renderWithRouter(ui, { route = '/', authenticated = false } = {}) {
  if (authenticated) {
    localStorage.setItem('devtrack_auth_token', 'test-token')
  }

  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  )
}
