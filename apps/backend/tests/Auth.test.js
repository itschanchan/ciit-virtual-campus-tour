import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const adminUser = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@ciit.edu.ph',
  fullName: 'CIIT Admin',
  role: 'admin',
}

const authState = vi.hoisted(() => ({
  login: async () => {
    throw new Error('Invalid credentials')
  },
  logout: async () => ({ ok: true }),
  getSessionUser: async () => null,
  refreshAccessToken: async () => ({ accessToken: 'mock-access-token' }),
}))

vi.mock('../services/AuthService.js', () => ({
  __esModule: true,
  default: {
    login: (...args) => authState.login(...args),
    logout: (...args) => authState.logout(...args),
    getSessionUser: (...args) => authState.getSessionUser(...args),
    refreshAccessToken: (...args) => authState.refreshAccessToken(...args),
  },
}))

import app from '../index.js'

describe('Admin auth routes', () => {
  beforeEach(() => {
    authState.login = async () => {
      throw new Error('Invalid credentials')
    }
    authState.logout = async () => ({ ok: true })
    authState.getSessionUser = async () => null
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('allows the deployed Vercel frontend origin through CORS', async () => {
    const response = await request(app)
      .options('/api/admin/login')
      .set('Origin', 'https://ciit-virtual-campus-tour.vercel.app')
      .set('Access-Control-Request-Method', 'POST')

    expect(response.headers['access-control-allow-origin']).toBe(
      'https://ciit-virtual-campus-tour.vercel.app',
    )
  })

  it('sets a cross-site refresh cookie in production', async () => {
    authState.login = async () => ({
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      user: adminUser,
    })
    vi.stubEnv('NODE_ENV', 'production')

    const response = await request(app)
      .post('/api/admin/login')
      .send({ username: 'admin', password: 'secret123' })
      .expect(200)

    const cookie = response.headers['set-cookie'][0]
    expect(cookie).toContain('SameSite=None')
    expect(cookie).toContain('Secure')
  })

  it('logs in an administrator and sets a secure cookie', async () => {
    authState.login = async (username, password) => {
      if (username !== 'admin' || password !== 'secret123') {
        throw new Error('Invalid credentials')
      }

      return {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: adminUser,
      }
    }

    const response = await request(app)
      .post('/api/admin/login')
      .send({ username: 'admin', password: 'secret123' })
      .expect(200)

    expect(response.body.user).toMatchObject({ username: 'admin', role: 'admin' })
    expect(response.headers['set-cookie'][0]).toContain('refreshToken=')
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
    expect(response.headers['set-cookie'][0]).toContain('Max-Age=')
  })

  it('rejects invalid login attempts', async () => {
    const response = await request(app)
      .post('/api/admin/login')
      .send({ username: 'admin', password: 'wrong' })
      .expect(401)

    expect(response.body).toMatchObject({ error: { code: 'INVALID_CREDENTIALS' } })
  })

  it('returns the current session user when a valid cookie is present', async () => {
    authState.getSessionUser = async () => adminUser
    authState.refreshAccessToken = async () => ({ accessToken: 'mock-access-token' })

    const response = await request(app)
      .get('/api/admin/session')
      .set('Cookie', ['refreshToken=mock-jwt'])
      .expect(200)

    expect(response.body).toMatchObject({ user: { username: 'admin', role: 'admin' } })
  })

  it('returns 401 JSON when GET /api/admin/session has no cookie', async () => {
    const response = await request(app)
      .get('/api/admin/session')
      .expect(401)

    expect(response.body).toMatchObject({ error: 'No active session' })
    expect(response.headers['content-type']).toMatch(/json/)
  })

  it('clears both refreshToken and token cookies on POST /api/admin/logout', async () => {
    authState.logout = async () => ({ ok: true })
    vi.stubEnv('NODE_ENV', 'production')

    const response = await request(app)
      .post('/api/admin/logout')
      .expect(200)

    expect(response.body).toMatchObject({ status: 'success', message: 'Logout successful' })

    const cookies = response.headers['set-cookie'] || []
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='))
    const tokenCookie = cookies.find((c) => c.startsWith('token='))

    expect(refreshCookie).toBeDefined()
    // Express clearCookie sets Expires to epoch instead of Max-Age=0
    expect(refreshCookie).toMatch(/Expires=.*1970/)
    expect(refreshCookie).toContain('SameSite=None')
    expect(refreshCookie).toContain('Secure')
    expect(refreshCookie).toContain('HttpOnly')

    expect(tokenCookie).toBeDefined()
    expect(tokenCookie).toMatch(/Expires=.*1970/)
    expect(tokenCookie).toContain('SameSite=None')
    expect(tokenCookie).toContain('Secure')
    expect(tokenCookie).toContain('HttpOnly')
  })
})
