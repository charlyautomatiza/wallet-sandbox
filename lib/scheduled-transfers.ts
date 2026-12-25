import type { ScheduledTransfer } from "@/store/transferSlice"

export type ScheduledFrequency = ScheduledTransfer["frequency"]

const frequencies: Record<ScheduledFrequency, string> = {
  once: "Una sola vez",
  daily: "Diario",
  weekly: "Semanal",
  monthly: "Mensual",
}

export function isScheduledFrequency(value: unknown): value is ScheduledFrequency {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(frequencies, value)
}

export function formatScheduledFrequency(value: ScheduledFrequency): string {
  return frequencies[value]
}

// The sandbox stores date-only schedules as UTC midnight. Format the selected
// calendar date in UTC so that negative timezone offsets do not shift the day.
export function formatScheduledDate(value: string, includeYear = true): string {
  return new Date(value).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    ...(includeYear && { year: "numeric" }),
    timeZone: "UTC",
  })
}

export function futureScheduledDate(value: FormDataEntryValue | null, now = new Date()): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value || date <= now) return null
  return date.toISOString()
}
