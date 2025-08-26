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

async function getOrgs() {
  const h = await headers()
  const host = h.get('host') || ''
  const proto = h.get('x-forwarded-proto') || 'http'
  const base = process.env.NEXT_PUBLIC_BASE_URL || (host ? `${proto}://${host}` : '')
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ')
  const res = await fetch(`${base}/api/orgs`, {
    headers: { cookie: cookieHeader }, cache: 'no-store'
  })
  if (!res.ok) return []
  return res.json()
}

export default async function OrgsIndex() {
  const me = await getMe()
  const orgs = await getOrgs()
  const isSuperuser = me?.platformRole === 'SUPERUSER'

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Organizations</h1>
        {isSuperuser && (
          <span className="px-2 py-1 bg-purple-100 text-purple-800 text-sm rounded">
            SUPERUSER
          </span>
        )}
      </div>

      {orgs.length > 0 ? (
        <div className="space-y-4">
          {isSuperuser && (
            <div className="text-sm text-gray-600 mb-4">
              As a superuser, you can see and manage all organizations.
            </div>
          )}
          
          <div className="grid gap-4">
            {orgs.map((org: any) => (
              <div key={org.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-medium">{org.name}</h3>
                    <div className="text-sm text-gray-500 mt-1">
                      {org._count?.memberships || 0} members
                    </div>
                    {org.userRole && (
                      <div className="text-sm text-blue-600 mt-1">
                        Your role: {org.userRole}
                      </div>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/orgs/${org.id}/members`} 
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      View Members
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="text-gray-500">
            {isSuperuser ? 'No organizations found in the system.' : 'You are not a member of any organizations.'}
          </div>
        </div>
      )}
    </div>
  )
}


