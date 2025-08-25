'use client'
import { useState } from 'react'
import type { MemberRow, Me, Role } from '../types'
import { useToast } from '../../../../../components/ui/ToastProvider'
import { useRouter } from 'next/navigation'

type Props = { members: MemberRow[]; currentUser: Me | null; orgId: string }

export default function MembersTable({ members: initial, currentUser, orgId }: Props) {
  const [rows, setRows] = useState<MemberRow[]>(initial)
  const { toast } = useToast()
  const router = useRouter()

  const myRole = currentUser?.memberships?.find(m => m.orgId === orgId)?.role

  const mutateLocally = (userId: string, role: Role) => {
    setRows(rs => rs.map(r => r.userId === userId ? { ...r, role } : r))
  }

  const updateRole = async (userId: string, nextRole: Role) => {
    const prev = rows.find(r => r.userId === userId)?.role as Role
    mutateLocally(userId, nextRole)
    try {
      const res = await fetch(`/api/orgs/${orgId}/members/${userId}`, {
        method: 'PATCH', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ role: nextRole })
      })
      if (!res.ok) throw new Error('Update role failed')
      toast({ title: 'Role updated' })
      router.refresh()
    } catch (e: any) {
      mutateLocally(userId, prev)
      toast({ title: 'Update role failed', description: e?.message || 'Please try again', variant: 'destructive' })
    }
  }

  const removeMember = async (userId: string) => {
    if (!confirm('Remove this member?')) return
    try {
      const res = await fetch(`/api/orgs/${orgId}/members/${userId}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) {
        const msg = res.status === 400 ? 'Cannot remove last owner' : 'Failed to remove member'
        throw new Error(msg)
      }
      toast({ title: 'Member removed' })
      setRows(rs => rs.filter(r => r.userId !== userId))
      router.refresh()
    } catch (e: any) {
      toast({ title: 'Remove failed', description: e?.message || 'Please try again', variant: 'destructive' })
    }
  }

  return (
    <div className="border rounded">
      <div className="grid grid-cols-4 gap-2 px-3 py-2 border-b text-sm font-medium">
        <div>Email</div>
        <div>Role</div>
        <div>Joined</div>
        <div>Actions</div>
      </div>
      {rows.map(m => {
        const canChangeOwner = myRole === 'OWNER'
        const canRemove = myRole === 'OWNER' || (myRole === 'ADMIN' && m.role !== 'OWNER')
        return (
          <div key={m.userId} className="grid grid-cols-4 gap-2 px-3 py-2 border-b items-center">
            <div className="truncate">{m.email}</div>
            <div>
              <span className="px-2 py-1 text-xs rounded bg-gray-100 mr-2">{m.role}</span>
              <select className="border rounded px-2 py-1"
                value={m.role}
                onChange={e => updateRole(m.userId, e.target.value as Role)}>
                <option value="MEMBER">MEMBER</option>
                <option value="ADMIN">ADMIN</option>
                {canChangeOwner && <option value="OWNER">OWNER</option>}
              </select>
            </div>
            <div className="text-sm text-gray-600">{m.joinedAt ? new Date(m.joinedAt).toLocaleDateString() : ''}</div>
            <div>
              <button disabled={!canRemove} className="text-red-600 disabled:opacity-50" onClick={() => removeMember(m.userId)}>Remove</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}


