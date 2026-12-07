import { useState } from "react"
import { Search, SlidersHorizontal, ChevronDown, RotateCcw } from "lucide-react"
import { Input } from "../../../components/ui/input"
import { Card } from "../../../components/ui/card"

export const CLASS_TABS = [
  { id: "toate", label: "Toate clasele" },
  { id: "Calculatoare", label: "Calculatoare și HPC" },
  { id: "Roboți", label: "Roboți și autonomie" },
  { id: "Kituri IoT", label: "Kituri IoT și FPGA" },
  { id: "Instrumente", label: "Instrumente și măsură" },
  { id: "Prototipare", label: "Prototipare și 3D" },
  { id: "Drone și vehicule", label: "Drone și vehicule" },
  { id: "Rețelistică și cyber", label: "Rețelistică și cyber" },
  { id: "Optoelectronică", label: "Optoelectronică" },
  { id: "Biomed și VR", label: "Biomed și VR" },
  { id: "Energetică și PLC", label: "Energetică și PLC" },
]

export const SPEC_KEYWORDS = [
  { id: "toate", label: "Dotare tehnică: toate", match: "" },
  {
    id: "gpu",
    label: "GPU / RTX / AI deep learning",
    match: "rtx|a100|h100|l40s|gpu|tops|ai",
  },
  {
    id: "ros",
    label: "ROS2 / brațe robotice",
    match: "ros2|axe|dof|robot|gripper",
  },
  {
    id: "fpga",
    label: "FPGA / embedded / MCU",
    match: "fpga|zynq|artix|stm32|cortex|jetson|lora",
  },
  {
    id: "rf",
    label: "Osciloscoape / RF / spectru",
    match: "mhz|ghz|gs/s|gsa/s|vna|osciloscop|spectru",
  },
  {
    id: "3d",
    label: "Imprimare 3D / laser / CNC",
    match: "corexy|fdm|sla|laser|cnc|pcb|smd",
  },
  {
    id: "drone",
    label: "LiDAR / RTK / drone",
    match: "rtk|lidar|dron|gnss|px4|rov",
  },
  {
    id: "net",
    label: "Switch L3 / firewall / SDR 5G",
    match: "sfp|poe|firewall|sdr|5g|otdr|hsm",
  },
  {
    id: "opt",
    label: "Fotonică / spectrometrie / camere",
    match: "nm|fps|laser|optic|microscop|interferometru",
  },
  {
    id: "bio",
    label: "EEG / EMG / BCI / căști VR",
    match: "eeg|emg|ecg|bci|vr|eye|haptic",
  },
  {
    id: "pwr",
    label: "Energetică / PLC / HIL",
    match: "hil|plc|simatic|kw|fotovoltaic|invertor",
  },
]

export interface ResourceFilterValues {
  search: string
  typeFilter: string
  deptFilter: string
  specFilter: string
  roomFilter: string
  statusFilter: string
  techFilter: string
  specKeywordFilter: string
}

interface ResourceFilterBarProps {
  filters: ResourceFilterValues
  classCounts: Record<string, number>
  departmentsList: string[]
  specializationsList: string[]
  roomsList: string[]
  activeFiltersCount: number
  isStudent: boolean
  onFilterChange: <K extends keyof ResourceFilterValues>(
    key: K,
    value: ResourceFilterValues[K]
  ) => void
  onResetFilters: () => void
}

const SELECT_CLASS =
  "h-9 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-900"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1 block">
      <span className="text-[11px] font-semibold text-neutral-500">{label}</span>
      {children}
    </label>
  )
}

const TECH_OPTIONS = [
  { id: "toate", label: "Toate" },
  { id: "DISPONIBILA", label: "Funcțională" },
  { id: "IN_MENTENANTA", label: "În mentenanță" },
  { id: "DEFECTA", label: "Defectă" },
]

export function ResourceFilterBar({
  filters,
  classCounts,
  departmentsList,
  specializationsList,
  roomsList,
  activeFiltersCount,
  isStudent,
  onFilterChange,
  onResetFilters,
}: ResourceFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const advancedActive =
    [filters.deptFilter, filters.specFilter, filters.specKeywordFilter].filter(
      (v) => v !== "toate"
    ).length + (!isStudent && filters.techFilter !== "toate" ? 1 : 0)

  return (
    <Card className="rounded-2xl border-neutral-200 bg-white p-5 shadow-none space-y-4">
      <div className="flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <Input
            id="catalog-search-input"
            type="text"
            placeholder="Caută după nume, cod inventar sau specificații (ex. RTX 4090, LiDAR)"
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
            className="pl-9 h-9 rounded-xl border-neutral-200 bg-neutral-50/40 text-xs"
          />
        </div>
        <select
          aria-label="Disponibilitate"
          value={filters.statusFilter}
          onChange={(e) => onFilterChange("statusFilter", e.target.value)}
          className={`${SELECT_CLASS} md:w-44`}
        >
          <option value="toate">Orice disponibilitate</option>
          <option value="Disponibil">Disponibil acum</option>
          <option value="Indisponibil">Indisponibil (mentenanță / defect)</option>
        </select>
        <select
          aria-label="Laborator"
          value={filters.roomFilter}
          onChange={(e) => onFilterChange("roomFilter", e.target.value)}
          className={`${SELECT_CLASS} md:w-44`}
        >
          <option value="toate">Toate laboratoarele</option>
          {roomsList.map((rm) => (
            <option key={rm} value={rm}>
              {rm}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CLASS_TABS.map((tab) => {
          const active = filters.typeFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange("typeFilter", tab.id)}
              className={`h-8 px-3 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                active
                  ? "bg-neutral-950 text-white"
                  : "bg-neutral-100/80 hover:bg-neutral-200/70 text-neutral-700 border border-neutral-200/70"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 rounded-full ${
                  active ? "bg-white/20 text-white" : "bg-white text-neutral-500"
                }`}
              >
                {classCounts[tab.id] || 0}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-neutral-950"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filtre avansate{advancedActive > 0 ? ` (${advancedActive})` : ""}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
          />
        </button>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-neutral-950"
          >
            <RotateCcw className="h-3 w-3" />
            Resetează filtrele ({activeFiltersCount})
          </button>
        )}
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Field label="Departament">
            <select
              value={filters.deptFilter}
              onChange={(e) => onFilterChange("deptFilter", e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="toate">Toate departamentele</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Specializare">
            <select
              value={filters.specFilter}
              onChange={(e) => onFilterChange("specFilter", e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="toate">Toate specializările</option>
              {specializationsList.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Dotare tehnică">
            <select
              value={filters.specKeywordFilter}
              onChange={(e) => onFilterChange("specKeywordFilter", e.target.value)}
              className={SELECT_CLASS}
            >
              {SPEC_KEYWORDS.map((kw) => (
                <option key={kw.id} value={kw.id}>
                  {kw.id === "toate" ? "Orice dotare" : kw.label}
                </option>
              ))}
            </select>
          </Field>
          {!isStudent && (
            <Field label="Stare tehnică">
              <select
                value={filters.techFilter}
                onChange={(e) => onFilterChange("techFilter", e.target.value)}
                className={SELECT_CLASS}
              >
                {TECH_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      )}
    </Card>
  )
}
