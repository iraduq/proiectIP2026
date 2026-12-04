import { useEffect, useState } from "react"
import { TOAST_EVENT, type ToastDetail } from "../../utils/notify"

interface Toast extends ToastDetail {
  id: number
}

const STYLES: Record<ToastDetail["kind"], string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-neutral-200 bg-white text-neutral-800",
}

export function ToastHost() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    let counter = 0
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail>).detail
      const id = ++counter
      setToasts((prev) => [...prev.slice(-3), { ...detail, id }])
      window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6000)
    }
    window.addEventListener(TOAST_EVENT, onToast)
    return () => window.removeEventListener(TOAST_EVENT, onToast)
  }, [])

  if (toasts.length === 0) return null
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${STYLES[t.kind]}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
