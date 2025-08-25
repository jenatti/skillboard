'use client'
import { useState } from 'react'
import { useToast } from '../../../../../components/ui/ToastProvider'

type Props = { orgId: string; canInvite: boolean }

export default function InviteForm({ orgId, canInvite }: Props) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'ADMIN'|'MEMBER'>('MEMBER')
  const [pending, setPending] = useState(false)
  const { toast } = useToast()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canInvite) return
    setPending(true)
    try {
      const res = await fetch(`/api/orgs/${orgId}/invites`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, role })
      })
      if (!res.ok) throw new Error('Invite failed')
      toast({ title: 'Invite sent' })
      setEmail(''); setRole('MEMBER')
    } catch (e: any) {
      toast({ title: 'Invite failed', description: e?.message || 'Please try again', variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex gap-2 items-end">
      <div className="flex-1">
        <label className="block text-sm mb-1">Email</label>
        <input className="border rounded px-3 py-2 w-full" placeholder="email@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm mb-1">Role</label>
        <select className="border rounded px-3 py-2" value={role} onChange={e=>setRole(e.target.value as any)}>
          <option value="MEMBER">MEMBER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </div>
      <button disabled={!canInvite || pending} className="bg-black text-white px-4 py-2 rounded disabled:opacity-50" type="submit">
        {pending ? 'Sending…' : 'Invite'}
      </button>
      {!canInvite && <span className="text-sm text-gray-500">Only owners/admins can invite</span>}
    </form>
  )
}


