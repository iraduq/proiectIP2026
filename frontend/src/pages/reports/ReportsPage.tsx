import { useEffect, useState } from "react"
import { BarChart3, CheckCircle2, Cpu, Download, Wrench } from "lucide-react"
import { AppLayout } from "../../components/layout/AppLayout"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card"
import { reportsApi } from "../../api/reports"
import type { ReportsSummary, StareRezervare } from "../../types"
import { notify } from "../../utils/notify"

const STATUS_LABELS: Record<string, string> = {
  IN_ASTEPTARE: "În așteptare",
  APROBATA: "Aprobate",
  FINALIZATA: "Finalizate",
  RESPINSA: "Respinse",
  ANULATA: "Anulate",
}

const TECH_LABELS: Record<string, { label: string; bar: string }> = {
  DISPONIBILA: { label: "Disponibile", bar: "bg-emerald-500" },
  IN_MENTENANTA: { label: "În mentenanță", bar: "bg-amber-500" },
  DEFECTA: { label: "Defecte", bar: "bg-red-500" },
}

const SCOPE_LABELS: Record<string, string> = {
  global: "Toată instituția (Administrator)",
  lab: "Laboratoarele gestionate",
  personal: "Rezervările proprii (Profesor)",
  student: "Rezervările proprii (Student)",
}

export function ReportsPage() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [exportStatus, setExportStatus] = useState<StareRezervare | "">("")
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    reportsApi
      .getSummary()
      .then((data) => {
        if (active) setSummary(data)
      })
      .catch(() => {
        if (active) notify.error("Nu am putut încărca datele de raportare.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleExportCsv = async () => {
    setExporting(true)
    try {
      await reportsApi.downloadReservationsCsv(exportStatus)
      notify.success("Raportul CSV a fost descărcat.")
    } catch {
      notify.error("Nu am putut genera fișierul CSV.")
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppLayout breadcrumbs={["Spațiu de lucru", "Rapoarte și export"]}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Rapoarte și export date
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Statistici de utilizare a resurselor și export al rezervărilor în format CSV compatibil Excel.
            </p>
          </div>
          {summary && (
            <Badge variant="secondary" className="self-start sm:self-auto">
              Domeniu: {SCOPE_LABELS[summary.scope] ?? summary.scope}
            </Badge>
          )}
        </div>

        <Card className="border-zinc-200 bg-white">
          <CardContent className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Export rezervări (CSV)</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Include cod UTF-8 cu diacritice și protecție împotriva formulelor periculoase în Excel.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                aria-label="Filtru stare export"
                value={exportStatus}
                onChange={(e) => setExportStatus(e.target.value as StareRezervare | "")}
                className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-xs text-zinc-800"
              >
                <option value="">Toate stările</option>
                <option value="IN_ASTEPTARE">În așteptare</option>
                <option value="APROBATA">Aprobate</option>
                <option value="FINALIZATA">Finalizate</option>
                <option value="RESPINSA">Respinse</option>
                <option value="ANULATA">Anulate</option>
              </select>
              <Button onClick={handleExportCsv} disabled={exporting} className="gap-2">
                <Download className="h-4 w-4" />
                {exporting ? "Se generează..." : "Exportă CSV"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="text-sm text-zinc-500 py-8 text-center">Se încarcă statisticile...</div>
        ) : summary ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-zinc-200 bg-white">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Total rezervări</span>
                    <BarChart3 className="h-4 w-4 text-zinc-400" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 mt-2">
                    {summary.total_reservations}
                  </div>
                </CardContent>
              </Card>
              <Card className="border-zinc-200 bg-white">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Rată de aprobare</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 mt-2">
                    {summary.approval_rate_pct}%
                  </div>
                </CardContent>
              </Card>
              <Card className="border-zinc-200 bg-white">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Resurse active</span>
                    <Cpu className="h-4 w-4 text-zinc-400" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 mt-2">
                    {summary.total_resources}
                  </div>
                </CardContent>
              </Card>
              <Card className="border-zinc-200 bg-white">
                <CardContent className="pt-5">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Intervenții jurnal tehnic</span>
                    <Wrench className="h-4 w-4 text-zinc-400" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 mt-2">
                    {summary.total_technical_entries}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-zinc-200 bg-white">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Distribuție rezervări pe stare</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(STATUS_LABELS).map(([key, label]) => {
                    const count = summary.reservations_by_status[key] ?? 0
                    const pct = summary.total_reservations > 0 ? Math.round((count / summary.total_reservations) * 100) : 0
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-700 font-medium">{label}</span>
                          <span className="text-zinc-500">{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                          <div className="h-full bg-zinc-900 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>

              <Card className="border-zinc-200 bg-white">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Starea tehnică a echipamentelor</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(TECH_LABELS).map(([key, cfg]) => {
                    const count = summary.resources_by_state[key] ?? 0
                    const pct = summary.total_resources > 0 ? Math.round((count / summary.total_resources) * 100) : 0
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-700 font-medium">{cfg.label}</span>
                          <span className="text-zinc-500">{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                          <div className={`h-full rounded-full ${cfg.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>

            <Card className="border-zinc-200 bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Top resurse rezervate</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.top_resources.length === 0 ? (
                  <p className="text-xs text-zinc-500">Nu există încă rezervări înregistrate în acest domeniu.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                          <th className="py-2 pr-4">Echipament</th>
                          <th className="py-2 pr-4">Cod inventar</th>
                          <th className="py-2 pr-4">Sală</th>
                          <th className="py-2 text-right">Rezervări</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.top_resources.map((item) => (
                          <tr key={item.resursa_id} className="border-b border-zinc-100 last:border-0">
                            <td className="py-2.5 pr-4 font-medium text-zinc-900">{item.nume}</td>
                            <td className="py-2.5 pr-4 text-zinc-600">{item.cod_inventar}</td>
                            <td className="py-2.5 pr-4 text-zinc-600">{item.sala_cod}</td>
                            <td className="py-2.5 text-right font-semibold text-zinc-900">
                              {item.total_rezervari}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </AppLayout>
  )
}
