import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { useAuth } from '../hooks/useAuth'

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
})

function TestAuthConsumer() {
  const { user, loading, isAuthenticated, login, logout, checkSession } = useAuth()

  return (
    <div>
      <div data-testid="user">{user ? `Logged in as ${user.username}` : 'Logged out'}</div>
      <div data-testid="loading">{loading ? 'loading' : 'idle'}</div>
      <div data-testid="authenticated">{isAuthenticated ? 'authenticated' : 'unauthenticated'}</div>
      <button data-testid="login-btn" onClick={() => login({ username: 'admin', password: 'secret' })}>Login</button>
      <button data-testid="logout-btn" onClick={logout}>Logout</button>
      <button data-testid="check-btn" onClick={checkSession}>Check</button>
    </div>
  )
}

describe('AuthContext', () => {
  it('clears tab-session marker on non-JSON session response', async () => {
    sessionStorage.setItem('ciit-admin-tab-session', 'active')
    const vercelHtml404 = `<!DOCTYPE html><html><body>The page cannot be found</body></html>`
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 404,
      text: async () => vercelHtml404,
      json: async () => { throw new Error('Unexpected token') },
    }))
    globalThis.fetch = fetchMock

    render(
      <AuthProvider>
        <TestAuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('unauthenticated')
    })
    expect(sessionStorage.getItem('ciit-admin-tab-session')).toBeNull()
  })

  it('clears tab-session marker and in-memory user on logout even when request rejects', async () => {
    sessionStorage.setItem('ciit-admin-tab-session', 'active')
    const fetchMock = vi.fn(async () => {
      throw new Error('Network error')
    })
    globalThis.fetch = fetchMock

    render(
      <AuthProvider>
        <TestAuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('unauthenticated')
    })

    fireEvent.click(screen.getByTestId('logout-btn'))

    await waitFor(() => {
      expect(screen.getByTestId('user').textContent).toBe('Logged out')
      expect(screen.getByTestId('authenticated').textContent).toBe('unauthenticated')
    })
    expect(sessionStorage.getItem('ciit-admin-tab-session')).toBeNull()
  })
})