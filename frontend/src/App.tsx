import type { ReactNode } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./context/AuthContext"
import {
  ProtectedRoute,
  canManageLab,
  canReadTechnical,
  canUseStaffArea,
  isAdminUser,
} from "./components/common/ProtectedRoute"
import { ToastHost } from "./components/common/ToastHost"
import { LoginPage } from "./pages/auth/LoginPage"
import { RegisterPage } from "./pages/auth/RegisterPage"
import { WelcomePage } from "./pages/welcome/WelcomePage"
import { DashboardPage } from "./pages/dashboard/DashboardPage"
import { AcademicAdminPage } from "./pages/academic/AcademicAdminPage"
import { AdminPage } from "./pages/admin/AdminPage"
import { RoomsPage } from "./pages/rooms/RoomsPage"
import { ResourcesPage } from "./pages/resources/ResourcesPage"
import { ResourceDetailPage } from "./pages/resources/ResourceDetailPage"
import { ReservationsPage } from "./pages/reservations/ReservationsPage"
import { TechnicalHistoryPage } from "./pages/technical/TechnicalHistoryPage"
import { ProfessorDashboardPage } from "./pages/professor/ProfessorDashboardPage"
import { LabPage } from "./pages/lab/LabPage"
import { GroupBookingPage } from "./pages/professor/GroupBookingPage"
import { ProfilePage } from "./pages/profile/ProfilePage"
import { ReportsPage } from "./pages/reports/ReportsPage"

type Guard = Parameters<typeof ProtectedRoute>[0]["allow"]

function guarded(element: ReactNode, allow?: Guard) {
  return <ProtectedRoute allow={allow}>{element}</ProtectedRoute>
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={guarded(<DashboardPage />)} />
          <Route path="/lab" element={guarded(<LabPage />, canManageLab)} />
          <Route path="/rooms" element={guarded(<RoomsPage />)} />
          <Route path="/resources" element={guarded(<ResourcesPage />)} />
          <Route path="/resources/:id" element={guarded(<ResourceDetailPage />)} />
          <Route path="/reservations" element={guarded(<ReservationsPage />)} />
          <Route path="/reports" element={guarded(<ReportsPage />)} />
          <Route path="/profile" element={guarded(<ProfilePage />)} />
          <Route path="/reservations/new" element={<Navigate to="/resources" replace />} />
          <Route
            path="/technical-history"
            element={guarded(<TechnicalHistoryPage />, canReadTechnical)}
          />
          <Route path="/admin" element={guarded(<AdminPage />, isAdminUser)} />
          <Route path="/admin/academic" element={guarded(<AcademicAdminPage />, isAdminUser)} />
          <Route path="/professor" element={guarded(<ProfessorDashboardPage />, canUseStaffArea)} />
          <Route
            path="/professor/group-booking"
            element={guarded(<GroupBookingPage />, canUseStaffArea)}
          />
          <Route path="/professor/approvals" element={<Navigate to="/professor" replace />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/" element={<WelcomePage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastHost />
    </AuthProvider>
  )
}

export default App
