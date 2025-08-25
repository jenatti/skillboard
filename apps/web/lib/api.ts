export async function apiFetch(path: string, options: RequestInit = {}, accessToken?: string) {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
  const headers = new Headers(options.headers)
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json')
  const res = await fetch(base + path, {
    credentials: 'include',
    ...options,
    headers
  })
  return res
}
