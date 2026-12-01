export function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'strict',
    secure: isProduction,
  }
}

export function readSessionToken(req) {
  if (!req || !req.cookies) {
    return null
  }

  return req.cookies.token ?? null
}

export function attachSessionCookie(res, token) {
  res.cookie('token', token, getCookieOptions())
}

export function clearSessionCookie(res) {
  res.clearCookie('token', getCookieOptions())
}
