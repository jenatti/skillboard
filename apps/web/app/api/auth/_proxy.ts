import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

function buildHeaders(req: NextRequest): Headers {
  const h = new Headers()
  const incoming = req.headers
  const ct = incoming.get('content-type')
  if (ct) h.set('content-type', ct)
  const auth = incoming.get('authorization')
  if (auth) h.set('authorization', auth)
  const cookieStore = cookies()
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ')
  if (cookieHeader) h.set('cookie', cookieHeader)
  return h
}

export async function proxyAuth(path: string, req: NextRequest, methodOverride?: string) {
  const method = methodOverride || req.method
  let body: BodyInit | undefined
  const ct = req.headers.get('content-type') || ''
  if (method !== 'GET' && method !== 'HEAD') {
    if (ct.includes('application/json')) {
      const json = await req.json().catch(() => undefined)
      body = json ? JSON.stringify(json) : undefined
    } else if (ct.includes('multipart/form-data')) {
      const form = await req.formData().catch(() => undefined)
      if (form) body = form as any
    } else if (ct.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData().catch(() => undefined)
      if (form) body = new URLSearchParams(Array.from(form.entries()) as any)
    } else {
      const buf = await req.arrayBuffer().catch(() => undefined)
      if (buf) body = Buffer.from(buf)
    }
  }

  const upstream = await fetch(API_BASE + path, {
    method,
    headers: buildHeaders(req),
    body,
    // important: allow cookies to pass through
    credentials: 'include' as RequestCredentials,
  })

  const data = await upstream.arrayBuffer()
  const resCT = upstream.headers.get('content-type')
  const next = new NextResponse(data, { status: upstream.status })
  if (resCT) next.headers.set('content-type', resCT)
  const sc = upstream.headers.get('set-cookie')
  if (sc) next.headers.append('set-cookie', sc)
  return next
}


