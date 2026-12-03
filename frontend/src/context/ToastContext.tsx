import React, { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, Sparkles, X, AlertCircle } from 'lucide-react'

type ToastType = 'success' | 'error' | 'info' | 'celebration'

interface Toast {
  id: number
  message: string
  type: ToastType
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
  celebrate: (message?: string) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null)

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const celebrate = useCallback((message = 'Dream completed! Another memory made forever.') => {
    setCelebrationMsg(message)
    setTimeout(() => {
      setCelebrationMsg(null)
    }, 4200)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast, celebrate }}>
      {children}

      {/* Celebration Banner */}
      <AnimatePresence>
        {celebrationMsg && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#F6DCE5] via-[#E9E2F7] to-[#DCE9DC] text-[#35313A] shadow-xl border border-white/60"
          >
            <Sparkles className="w-6 h-6 text-[#9B5B78] animate-pulse" />
            <div>
              <p className="font-display font-semibold text-base">Celebration Time!</p>
              <p className="text-xs opacity-85">{celebrationMsg}</p>
            </div>
            <button onClick={() => setCelebrationMsg(null)} className="ml-2 p-1 rounded-full hover:bg-black/5">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg border border-black/5 bg-[var(--bg-card)] text-[var(--text-primary)]"
            >
              {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
              {t.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />}
              {t.type === 'info' && <Info className="w-5 h-5 text-[#7B679E] shrink-0" />}
              {t.type === 'celebration' && <Sparkles className="w-5 h-5 text-[#B46582] shrink-0" />}
              <span className="text-sm flex-1">{t.message}</span>
              <button
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="opacity-50 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
