import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../lib/icons'
import styles from './Toast.module.css'

type ToastKind = 'success' | 'error' | 'info'

const kindIcon: Record<ToastKind, string> = {
  success: 'success',
  error: 'error',
  info: 'info',
}
interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {})

export const useToast = () => useContext(ToastContext)

let nextId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = ++nextId
    setItems((prev) => [...prev, { id, message, kind }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 2400)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={styles.viewport} aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={`${styles.toast} ${styles[item.kind]}`}>
            <FontAwesomeIcon icon={icon(kindIcon[item.kind])} />
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
