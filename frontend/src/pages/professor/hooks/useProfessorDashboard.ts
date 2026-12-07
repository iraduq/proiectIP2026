import { useCallback, useEffect, useState } from "react"
import { reservationsApi } from "../../../api/reservations"
import { resourcesApi } from "../../../api/resources"
import { notify, apiErrorMessage } from "../../../utils/notify"
import type { Reservation, Resource } from "../../../types"

export function useProfessorDashboard(canApproveRequests: boolean, userId?: number) {
  const [resources, setResources] = useState<Resource[]>([])
  const [resourcesTotal, setResourcesTotal] = useState(0)
  const [pendingRequests, setPendingRequests] = useState<Reservation[]>([])
  const [myReservations, setMyReservations] = useState<Reservation[]>([])
  const [selectedRequest, setSelectedRequest] = useState<Reservation | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [isActing, setIsActing] = useState(false)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const loadDashboardData = useCallback(async () => {
    try {
      const resData = await resourcesApi.getResources({ limit: 3 })
      setResources(resData.items)
      setResourcesTotal(resData.total)

      if (canApproveRequests) {
        const reqData = await reservationsApi.getReservations({
          stare: "IN_ASTEPTARE",
          limit: 10,
        })
        setPendingRequests(reqData.items)
      } else {
        const ownData = await reservationsApi.getReservations({
          utilizator_id: userId,
          limit: 10,
        })
        setMyReservations(ownData.items)
      }
    } catch (err) {
      notify.error(apiErrorMessage(err, "Nu am putut încărca panoul. Reîncarcă pagina."))
    }
  }, [canApproveRequests, userId])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const handleApprove = async (id: number) => {
    setIsActing(true)
    setActionError(null)
    try {
      await reservationsApi.approveReservation(id)
      setActionSuccess("Rezervarea a fost aprobată de reprezentantul de laborator.")
      setSelectedRequest(null)
      loadDashboardData()
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string } } }
      setActionError(errorObj.response?.data?.detail || "Eroare la aprobare.")
    } finally {
      setIsActing(false)
    }
  }

  const handleReject = async (id: number) => {
    if (!rejectionReason.trim()) {
      setActionError("Motivul respingerii este obligatoriu.")
      return
    }
    setIsActing(true)
    setActionError(null)
    try {
      await reservationsApi.rejectReservation(id, rejectionReason.trim())
      setActionSuccess("Rezervarea a fost respinsă.")
      setSelectedRequest(null)
      setRejectionReason("")
      loadDashboardData()
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string } } }
      setActionError(errorObj.response?.data?.detail || "Eroare la respingere.")
    } finally {
      setIsActing(false)
    }
  }

  return {
    resourcesCount: resourcesTotal,
    displayCatalog: resources.slice(0, 3),
    pendingRequests,
    pendingCount: pendingRequests.length,
    myReservations,
    profActivitiesCount: myReservations.length,
    selectedRequest,
    setSelectedRequest,
    rejectionReason,
    setRejectionReason,
    isActing,
    actionSuccess,
    setActionSuccess,
    actionError,
    setActionError,
    handleApprove,
    handleReject,
  }
}
