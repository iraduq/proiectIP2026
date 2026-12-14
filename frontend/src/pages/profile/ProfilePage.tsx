import { useState, type FormEvent } from "react"
import { KeyRound, ShieldCheck, User as UserIcon } from "lucide-react"
import { AppLayout } from "../../components/layout/AppLayout"
import { roleLabel } from "../../components/layout/navItems"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card"
import { Input } from "../../components/ui/input"
import { useAuth } from "../../context/AuthContext"
import { authApi } from "../../api/auth"
import { notify } from "../../utils/notify"

function splitName(fullName: string | undefined): { first: string; last: string } {
  const parts = (fullName ?? "").trim().split(/\s+/)
  if (parts.length <= 1) return { first: parts[0] ?? "", last: "" }
  return { first: parts[0], last: parts.slice(1).join(" ") }
}

function getApiErrorDetail(err: unknown, fallback: string): string {
  const obj = err as { response?: { data?: { detail?: string } } }
  return obj?.response?.data?.detail || fallback
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const initial = splitName(user?.nume)

  const [firstName, setFirstName] = useState(initial.first)
  const [lastName, setLastName] = useState(initial.last)
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!firstName.trim() || !lastName.trim()) {
      notify.error("Completează atât prenumele, cât și numele de familie.")
      return
    }
    setSavingProfile(true)
    try {
      await authApi.updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      })
      await refreshUser()
      notify.success("Datele de profil au fost actualizate.")
    } catch (err) {
      notify.error(getApiErrorDetail(err, "Nu am putut actualiza profilul."))
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordError(null)

    if (newPassword.length < 8) {
      setPasswordError("Parola nouă trebuie să aibă cel puțin 8 caractere.")
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Parola nouă și confirmarea nu coincid.")
      return
    }

    setSavingPassword(true)
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      notify.success("Parola a fost schimbată cu succes.")
    } catch (err) {
      const msg = getApiErrorDetail(err, "Nu am putut schimba parola.")
      setPasswordError(msg)
      notify.error(msg)
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <AppLayout breadcrumbs={["Spațiu de lucru", "Profilul meu"]}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Profil și securitate cont
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Vizualizează informațiile contului, actualizează datele personale și schimbă parola de acces.
          </p>
        </div>

        <Card className="border-zinc-200 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-zinc-700" />
              Informații cont și rol RBAC
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-xs text-zinc-500 block">Nume complet</span>
              <span className="font-medium text-zinc-900">{user?.nume ?? "—"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Email instituțional</span>
              <span className="font-medium text-zinc-900">{user?.email ?? "—"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Rol</span>
              <Badge variant="secondary" className="mt-0.5">
                {roleLabel(user?.rol)}
              </Badge>
            </div>
            {user?.numar_matricol && (
              <div>
                <span className="text-xs text-zinc-500 block">Număr matricol</span>
                <span className="font-medium text-zinc-900">{user.numar_matricol}</span>
              </div>
            )}
            {user?.facultate_nume && (
              <div className="md:col-span-2">
                <span className="text-xs text-zinc-500 block">Facultate</span>
                <span className="font-medium text-zinc-900">{user.facultate_nume}</span>
              </div>
            )}
            {user?.id_angajat != null && (
              <div>
                <span className="text-xs text-zinc-500 block">ID angajat</span>
                <span className="font-medium text-zinc-900">#{user.id_angajat}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-zinc-200 bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-zinc-700" />
                Actualizare date personale
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-first-name" className="text-xs font-medium text-zinc-700">
                    Prenume
                  </label>
                  <Input
                    id="profile-first-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Prenume"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="profile-last-name" className="text-xs font-medium text-zinc-700">
                    Nume de familie
                  </label>
                  <Input
                    id="profile-last-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Nume de familie"
                    required
                  />
                </div>
                <Button type="submit" disabled={savingProfile} className="w-full">
                  {savingProfile ? "Se salvează..." : "Salvează modificările"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-zinc-200 bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-zinc-700" />
                Schimbare parolă
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="current-password" className="text-xs font-medium text-zinc-700">
                    Parola curentă
                  </label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="new-password" className="text-xs font-medium text-zinc-700">
                    Parola nouă
                  </label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 8 caractere, literă mare, cifră, simbol"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="text-xs font-medium text-zinc-700">
                    Confirmă parola nouă
                  </label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                {passwordError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    {passwordError}
                  </p>
                )}
                <Button type="submit" variant="outline" disabled={savingPassword} className="w-full">
                  {savingPassword ? "Se actualizează..." : "Actualizează parola"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
