export type ToastKind = "error" | "success" | "info"
export interface ToastDetail {
  kind: ToastKind
  message: string
}
export const TOAST_EVENT = "app:toast"

function emit(kind: ToastKind, message: string) {
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, message } }))
}

/** Notificări non-blocante (înlocuiesc alert()). */
export const notify = {
  error: (message: string) => emit("error", message),
  success: (message: string) => emit("success", message),
  info: (message: string) => emit("info", message),
}

/** Extrage mesajul de eroare returnat de API (detail) sau folosește un text implicit. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === "string" && detail ? detail : fallback
}
