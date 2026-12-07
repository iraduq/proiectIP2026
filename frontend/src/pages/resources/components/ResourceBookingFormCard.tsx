import { Clock } from "lucide-react"
import { Card } from "../../../components/ui/card"
import { Badge } from "../../../components/ui/badge"
import { Button } from "../../../components/ui/button"
import { Textarea } from "../../../components/ui/textarea"
import { BookingQuickDuration } from "./BookingQuickDuration"
import { BookingStatusNotice } from "./BookingStatusNotice"

interface ResourceBookingFormCardProps {
  bookingMode: "HOURLY" | "MULTIDAY"
  onBookingModeChange: (mode: "HOURLY" | "MULTIDAY") => void
  formattedSelectedRange: string
  durationSummaryLabel: string
  displayTitle: string
  displayRoom: string
  durationHours: number
  multiDaysCount: number
  purpose: string
  onPurposeChange: (val: string) => void
  hasSlotConflict: boolean
  activeCount: number
  maxLimit: number
  isSubmitting: boolean
  onQuickHours: (hours: number) => void
  onQuickDays: (days: number) => void
  errorMsg?: string | null
  onSubmit: (e: React.FormEvent) => void
}

export function ResourceBookingFormCard({
  bookingMode,
  onBookingModeChange,
  formattedSelectedRange,
  durationSummaryLabel,
  displayTitle,
  displayRoom,
  durationHours,
  multiDaysCount,
  purpose,
  onPurposeChange,
  hasSlotConflict,
  activeCount,
  maxLimit,
  isSubmitting,
  onQuickHours,
  onQuickDays,
  errorMsg,
  onSubmit,
}: ResourceBookingFormCardProps) {
  return (
    <Card
      id="booking-section"
      className="rounded-2xl border-neutral-200 bg-white p-6 shadow-none space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-neutral-800" />
          <h2 className="text-sm font-bold text-neutral-900">Interval selectat</h2>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100 p-0.5">
          <button
            type="button"
            onClick={() => onBookingModeChange("HOURLY")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              bookingMode === "HOURLY"
                ? "bg-white text-neutral-950 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Pe ore
          </button>
          <button
            type="button"
            onClick={() => onBookingModeChange("MULTIDAY")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              bookingMode === "MULTIDAY"
                ? "bg-white text-neutral-950 shadow-sm"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Pe zile
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-neutral-100/80 border border-neutral-200/80 px-4 py-3.5 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-neutral-900">{formattedSelectedRange}</div>
          <div className="text-xs text-neutral-500 mt-0.5">
            {durationSummaryLabel} · {displayTitle} · {displayRoom}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-neutral-500 -mt-2">
        Alege ora de început din calendarul de mai sus, apoi durata.
      </p>

      <BookingQuickDuration
        bookingMode={bookingMode}
        durationHours={durationHours}
        multiDaysCount={multiDaysCount}
        onQuickHours={onQuickHours}
        onQuickDays={onQuickDays}
      />

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-neutral-800">Scop / proiect</label>
            <Badge
              variant="outline"
              className="rounded-md bg-neutral-100 border-neutral-200 text-neutral-500 text-[10px] font-medium px-1.5 py-0"
            >
              Opțional
            </Badge>
          </div>
          <Textarea
            rows={2}
            maxLength={200}
            placeholder="Ex. proiect licență, măsurători laborator"
            value={purpose}
            onChange={(e) => onPurposeChange(e.target.value)}
            className="rounded-xl border-neutral-200 text-xs resize-none"
          />
                  </div>

        <BookingStatusNotice
          hasSlotConflict={hasSlotConflict}
          formattedSelectedRange={formattedSelectedRange}
          activeCount={activeCount}
          maxLimit={maxLimit}
        />

        {errorMsg && (
          <div
            id="booking-error"
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {errorMsg}
          </div>
        )}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold shadow-sm"
        >
          {isSubmitting ? "Se procesează..." : "Continuă cu rezervarea"}
        </Button>

      </form>
    </Card>
  )
}
