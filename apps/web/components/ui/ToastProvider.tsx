'use client'
import { createContext, use, useCallback, useMemo, useState } from 'react'

type Toast = { id: number; title: string; description?: string; variant?: 'default'|'destructive' }
type Ctx = { toast: (t: Omit<Toast,'id'>) => void }
const C = createContext<Ctx | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const toast = useCallback((t: Omit<Toast,'id'>) => {
    const id = Date.now() + Math.random()
    setToasts(ts => [...ts, { id, ...t }])
    setTimeout(() => setToasts(ts => ts.filter(x => x.id !== id)), 3000)
  }, [])
  const value = useMemo(() => ({ toast }), [toast])
  return (
    <C.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {toasts.map(t => (
          <div key={t.id} className={`rounded px-4 py-2 shadow text-white ${t.variant==='destructive'?'bg-red-600':'bg-gray-900'}`}>
            <div className="font-medium">{t.title}</div>
            {t.description && <div className="text-sm opacity-90">{t.description}</div>}
          </div>
        ))}
      </div>
    </C.Provider>
  )
}

export function useToast() {
  const v = use(C)
  if (!v) throw new Error('useToast must be used within ToastProvider')
  return v
}


