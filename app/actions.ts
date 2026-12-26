"use server"

import { revalidatePath } from "next/cache"
import { randomUUID } from "node:crypto"
import type { ScheduledTransfer } from "@/store/transferSlice"
import { futureScheduledDate, isScheduledFrequency } from "@/lib/scheduled-transfers"

type ActionResult<T> = { success: true; data: T; error?: undefined } | { success: false; data?: undefined; error: string }

export type ScheduleActionResult = ActionResult<ScheduledTransfer>
export type UpdateScheduleActionResult = ActionResult<{ transferId: string; updates: Partial<ScheduledTransfer> }>
export type CancelScheduleActionResult = ActionResult<{ transferId: string }>

// The local sandbox has no logging service. Emit structured server diagnostics
// without contacts, amounts, comments, form data or exception contents.
function logActionFailure(operation: "request_money" | "schedule_transfer" | "update_schedule" | "cancel_schedule") {
  process.stderr.write(JSON.stringify({ level: "error", event: "wallet_action_failed", operation }) + "\n")
}


export async function handleTransfer(prevState: any, formData: FormData) {
  try {
    const amount = formData.get("amount")
    const reason = formData.get("reason") || "Varios"
    const comment = formData.get("comment") || ""
    const contactId = formData.get("contactId")
    const contactName = formData.get("contactName")

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Simulate successful transfer
    console.log("Transfer processed:", {
      amount,
      reason,
      comment,
      contactId,
      contactName,
      timestamp: new Date().toISOString(),
    })

    revalidatePath("/transfer")
    return {
      success: true,
      data: {
        amount: Number(amount),
        reason,
        comment,
        contactId,
        contactName,
        date: new Date().toLocaleDateString(),
        timestamp: new Date().toISOString(),
      },
    }
  } catch (error) {
    console.error("Transfer failed:", error)
    return {
      success: false,
      error: "Failed to process transfer. Please try again.",
    }
  }
}

export async function handleRequestMoney(prevState: any, formData: FormData) {
  try {
    const amount = formData.get("amount")
    const description = formData.get("description")

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    revalidatePath("/request")
    return {
      success: true,
      data: {
        amount,
        description,
        date: new Date().toLocaleDateString(),
      },
    }
  } catch (error) {
    logActionFailure("request_money")
    return { error: "Failed to process request" }
  }
}

export async function handleScheduleTransfer(_prevState: unknown, formData: FormData): Promise<ScheduleActionResult> {
  try {
    const rawAmount = formData.get("amount")
    const amount = typeof rawAmount === "string" ? Number(rawAmount) : NaN
    const reason = formData.get("reason") || "Varios"
    const comment = formData.get("comment") || ""
    const contactId = formData.get("contactId")
    const contactName = formData.get("contactName")
    const scheduledDate = futureScheduledDate(formData.get("scheduledDate"))
    const frequency = formData.get("frequency") || "once"

    if (!scheduledDate) return { success: false, error: "La fecha programada debe ser futura" }
    if (!Number.isFinite(amount) || amount <= 0 || typeof contactId !== "string" || !contactId ||
      typeof contactName !== "string" || !contactName || typeof reason !== "string" ||
      typeof comment !== "string" || !isScheduledFrequency(frequency)) {
      return { success: false, error: "Los datos de la transferencia no son válidos" }
    }

    // Simulate a local sandbox response; no transfer will be executed.
    await new Promise((resolve) => setTimeout(resolve, 1500))
    const scheduledTransfer: ScheduledTransfer = {
      id: `scheduled_${randomUUID()}`,
      amount,
      reason,
      comment,
      contactId,
      contactName,
      scheduledDate,
      frequency,
      active: true,
      createdAt: new Date().toISOString(),
      nextExecution: scheduledDate,
    }

    revalidatePath("/transfer/scheduled")
    revalidatePath("/")
    return { success: true, data: scheduledTransfer }
  } catch {
    logActionFailure("schedule_transfer")
    return { success: false, error: "No se pudo programar la transferencia. Intenta nuevamente." }
  }
}

export async function handleUpdateScheduledTransfer(_prevState: unknown, formData: FormData): Promise<UpdateScheduleActionResult> {
  try {
    const transferId = formData.get("transferId")
    const rawAmount = formData.get("amount")
    const reason = formData.get("reason")
    const comment = formData.get("comment")
    const rawDate = formData.get("scheduledDate")
    const frequency = formData.get("frequency")
    const updates: Partial<ScheduledTransfer> = {}

    if (typeof transferId !== "string" || !transferId) return { success: false, error: "ID de transferencia requerido" }
    if (rawAmount !== null) {
      const amount = typeof rawAmount === "string" ? Number(rawAmount) : NaN
      if (!Number.isFinite(amount) || amount <= 0) return { success: false, error: "Monto no válido" }
      updates.amount = amount
    }
    if (reason !== null) {
      if (typeof reason !== "string" || !reason) return { success: false, error: "Motivo no válido" }
      updates.reason = reason
    }
    if (comment !== null) {
      if (typeof comment !== "string") return { success: false, error: "Comentario no válido" }
      updates.comment = comment
    }
    if (rawDate !== null) {
      const date = futureScheduledDate(rawDate)
      if (!date) return { success: false, error: "La fecha programada debe ser futura" }
      updates.scheduledDate = date
      updates.nextExecution = date
    }
    if (frequency !== null) {
      if (!isScheduledFrequency(frequency)) return { success: false, error: "Frecuencia no válida" }
      updates.frequency = frequency
    }

    await new Promise((resolve) => setTimeout(resolve, 1000))
    revalidatePath("/transfer/scheduled")
    return { success: true, data: { transferId, updates } }
  } catch {
    logActionFailure("update_schedule")
    return { success: false, error: "No se pudo actualizar la transferencia programada." }
  }
}

export async function handleCancelScheduledTransfer(_prevState: unknown, formData: FormData): Promise<CancelScheduleActionResult> {
  try {
    const transferId = formData.get("transferId")
    if (typeof transferId !== "string" || !transferId) return { success: false, error: "ID de transferencia requerido" }

    await new Promise((resolve) => setTimeout(resolve, 800))
    revalidatePath("/transfer/scheduled")
    return { success: true, data: { transferId } }
  } catch {
    logActionFailure("cancel_schedule")
    return { success: false, error: "No se pudo cancelar la transferencia programada." }
  }
}
