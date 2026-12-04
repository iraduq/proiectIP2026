interface BookingQuickDurationProps {
  bookingMode: "HOURLY" | "MULTIDAY"
  durationHours: number
  multiDaysCount: number
  onQuickHours: (hours: number) => void
  onQuickDays: (days: number) => void
}

const HOUR_OPTIONS = [1, 2, 4, 8]
const DAY_OPTIONS = [1, 2, 3, 7, 14]

export function BookingQuickDuration({
  bookingMode,
  durationHours,
  multiDaysCount,
  onQuickHours,
  onQuickDays,
}: BookingQuickDurationProps) {
  const hourly = bookingMode === "HOURLY"
  const options = hourly ? HOUR_OPTIONS : DAY_OPTIONS
  const current = hourly ? durationHours : multiDaysCount
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-neutral-700">Cât timp ai nevoie?</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => (hourly ? onQuickHours(n) : onQuickDays(n))}
            className={`h-8 px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              current === n
                ? "bg-neutral-950 text-white"
                : "bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-200"
            }`}
          >
            {n} {hourly ? (n === 1 ? "oră" : "ore") : n === 1 ? "zi" : "zile"}
          </button>
        ))}
      </div>
    </div>
  )
}
