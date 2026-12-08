import { api } from "./client"
import type { ReportsSummary, StareRezervare } from "../types"

export const reportsApi = {
  async getSummary(): Promise<ReportsSummary> {
    const { data } = await api.get<ReportsSummary>("/reports/summary")
    return data
  },

  async downloadReservationsCsv(stare?: StareRezervare | ""): Promise<void> {
    const params = stare ? { stare } : undefined
    const response = await api.get<Blob>("/reports/reservations.csv", {
      params,
      responseType: "blob",
      headers: { Accept: "text/csv, application/json, */*" },
    })
    const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = stare ? `raport_rezervari_${stare.toLowerCase()}.csv` : "raport_rezervari.csv"
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
}
