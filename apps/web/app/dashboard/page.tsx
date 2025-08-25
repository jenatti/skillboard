'use client'
import { useEffect } from 'react'
import { useRequireAuth } from '../../context/AuthContext'

export default function DashboardPage() {
  const { user, logout } = useRequireAuth()

  useEffect(() => {}, [user])

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="bg-white dark:bg-neutral-900 rounded shadow p-6 mt-6">
        <p>Hello{user?.email ? `, ${user.email}` : ''}</p>
      </div>
    </div>
  )
}


