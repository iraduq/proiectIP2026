import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import type { User } from "../../types"

type Access = (user: User) => boolean

interface Props {
  children: ReactNode
  /** Regula de acces suplimentară (rol / permisiune). Fără ea, e suficient să fii autentificat. */
  allow?: Access
}

export const isAdminUser: Access = (u) =>
  u.rol === "ADMINISTRATOR" || Boolean(u.permissions?.includes("structure:manage"))

export const canManageLab: Access = (u) => u.rol === "RESPONSABIL_LABORATOR" || isAdminUser(u)

export const canUseStaffArea: Access = (u) => u.rol === "PROFESOR" || canManageLab(u)

export const canReadTechnical: Access = (u) =>
  canManageLab(u) || Boolean(u.permissions?.includes("technical_history:read"))

export function ProtectedRoute({ children, allow }: Props) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="text-xs text-neutral-500 font-medium">Se verifică autentificarea...</div>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (allow && !allow(user)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}
