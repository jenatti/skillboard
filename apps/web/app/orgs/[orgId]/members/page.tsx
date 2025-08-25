import { cookies, headers } from 'next/headers'
import InviteForm from './components/InviteForm'
import MembersTable from './components/MembersTable'
import type { MemberRow, Me } from './types'

async function getMe(): Promise<Me | null> {
  const h = await headers()
  const host = h.get('host') || ''
  const proto = h.get('x-forwarded-proto') || 'http'
  const base = process.env.NEXT_PUBLIC_BASE_URL || (host ? `${proto}://${host}` : '')
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ')
  const res = await fetch(`${base}/api/auth/me`, {
    headers: { cookie: cookieHeader },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return res.json()
}

async function getMembers(orgId: string): Promise<MemberRow[] | null> {
  const h = await headers()
  const host = h.get('host') || ''
  const proto = h.get('x-forwarded-proto') || 'http'
  const base = process.env.NEXT_PUBLIC_BASE_URL || (host ? `${proto}://${host}` : '')
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ')
  const res = await fetch(`${base}/api/orgs/${orgId}/members`, {
    headers: { cookie: cookieHeader },
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 403) return null
    throw new Error('Failed to load members')
  }
  return res.json()
}

export default async function MembersPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const [me, members] = await Promise.all([getMe(), getMembers(orgId)])
  const roleInOrg = me?.memberships?.find(m => m.orgId === orgId)?.role
  const canInvite = roleInOrg === 'OWNER' || roleInOrg === 'ADMIN'
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Members</h1>
      <InviteForm orgId={orgId} canInvite={!!canInvite} />
      {members ? (
        <MembersTable members={members} currentUser={me} orgId={orgId} />
      ) : (
        <div className="text-sm text-gray-600">You don’t have permission to view this organization’s members.</div>
      )}
      {!canInvite && <div className="text-sm text-gray-600">You don’t have permission to manage members.</div>}
    </div>
  )
}


