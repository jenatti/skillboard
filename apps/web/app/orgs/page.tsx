import Link from 'next/link'
import { cookies, headers } from 'next/headers'

async function getMe() {
  const h = await headers()
  const host = h.get('host') || ''
  const proto = h.get('x-forwarded-proto') || 'http'
  const base = process.env.NEXT_PUBLIC_BASE_URL || (host ? `${proto}://${host}` : '')
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ')
  const res = await fetch(`${base}/api/auth/me`, {
    headers: { cookie: cookieHeader }, cache: 'no-store'
  })
  if (!res.ok) return null
  return res.json()
}

export default async function OrgsIndex() {
  const me = await getMe()
  const orgId = me?.memberships?.[0]?.orgId
  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Organizations</h1>
      {orgId ? (
        <div className="space-y-2">
          <div>Your primary org</div>
          <Link href={`/orgs/${orgId}/members`} className="text-blue-600 underline">Go to Members</Link>
        </div>
      ) : (
        <div>No organizations found.</div>
      )}
    </div>
  )
}


