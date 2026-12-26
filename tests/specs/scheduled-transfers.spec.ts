import { test, expect } from "@playwright/test"
import { ScheduledTransfersPage } from "../pages/ScheduledTransfersPage"

test.describe("Transferencias Programadas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("wallet-ready")).toBeAttached()
  })

  test("el dashboard vacío mantiene acceso a la gestión", async ({ page }) => {
    await expect(page.getByTestId("no-upcoming-transfers")).toBeVisible()
    await page.getByTestId("view-all-scheduled-link").click()
    await expect(page).toHaveURL(/\/transfer\/scheduled$/)
    await expect(page.getByTestId("empty-state")).toBeVisible()
  })

  test("programa exactamente una transferencia y muestra la fecha seleccionada", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    const errors: string[] = []
    page.on("pageerror", error => errors.push(error.message))
    page.on("console", message => {
      if (message.type() === "error" && /not wrapped in a transition|outside of a transition|Cannot update a component|Maximum update depth/i.test(message.text())) {
        errors.push(message.text())
      }
    })
    const date = await scheduled.create()
    const [year, month, day] = date.split("-")
    await expect(page.getByTestId("transfer-details")).toContainText(`${day}/${month}/${year}`)
    await scheduled.viewList()
    await expect(scheduled.transfers).toHaveCount(1)
    await expect(scheduled.transfers).toContainText("Una sola vez")
    expect(errors).toEqual([])
  })

  test("permite modificar dos veces la misma transferencia sin duplicarla", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    const warnings: string[] = []
    page.on("console", message => {
      if (message.type() === "error" && /not wrapped in a transition|outside of a transition|Cannot update a component|Maximum update depth/i.test(message.text())) warnings.push(message.text())
    })
    await scheduled.create()
    await scheduled.viewList()
    await scheduled.updateAmount("123")
    await expect(scheduled.transfers).toContainText("$123")
    await scheduled.updateAmount("456")
    await expect(scheduled.transfers).toContainText("$456")
    await expect(scheduled.transfers).toHaveCount(1)
    expect(warnings).toEqual([])
  })

  test("solicita confirmación antes de cancelar una transferencia", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    await scheduled.create()
    await scheduled.viewList()
    const cancel = scheduled.transfers.getByRole("button", { name: /Cancelar transferencia/ })
    await cancel.click()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Conservar transferencia" }).click()
    await expect(scheduled.transfers).toHaveCount(1)
    await cancel.click()
    await dialog.getByRole("button", { name: "Confirmar cancelación" }).click()
    await expect(page.getByTestId("empty-state")).toBeVisible()
    await expect(scheduled.transfers).toHaveCount(0)
  })

  test("permite abrir la gestión desde Más y Transferir sin perder los registros", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    await scheduled.create()
    await page.getByRole("link", { name: "Más", exact: true }).click()
    await page.getByTestId("more-scheduled-link").click()
    await expect(scheduled.transfers).toHaveCount(1)
    await page.getByRole("navigation").getByRole("link", { name: "Transferir", exact: true }).click()
    const link = page.getByTestId("transfer-scheduled-link")
    await expect(link).toContainText("1 activa")
    await link.click()
    await expect(scheduled.transfers).toHaveCount(1)
  })

  test("conserva las canceladas en el historial, separadas de las activas, y filtra por fecha", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    const date = await scheduled.create()
    await scheduled.viewList()
    const item = scheduled.transfers
    await item.getByRole("button", { name: /Cancelar transferencia/ }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar cancelación" }).click()
    await expect(scheduled.transfers).toHaveCount(0)
    await page.getByRole("button", { name: "Canceladas", exact: true }).click()
    await expect(scheduled.transfers).toHaveCount(1)
    await expect(scheduled.transfers).toContainText("Cancelada")
    await expect(scheduled.transfers.getByRole("button")).toHaveCount(0)
    const dateFilter = page.getByLabel("Filtrar por fecha")
    await dateFilter.fill(date)
    await expect(scheduled.transfers).toHaveCount(1)
    const otherDay = new Date(date)
    otherDay.setUTCDate(otherDay.getUTCDate() + 1)
    await dateFilter.fill(otherDay.toISOString().slice(0, 10))
    await expect(scheduled.transfers).toHaveCount(0)
    await page.getByRole("button", { name: "Quitar filtro de fecha" }).click()
    await page.getByRole("button", { name: "Todas", exact: true }).click()
    await expect(scheduled.transfers).toHaveCount(1)
    await page.getByRole("button", { name: "Activas", exact: true }).click()
    await expect(scheduled.transfers).toHaveCount(0)
  })

  test("conserva el acceso al flujo inmediato", async ({ page }) => {
    const scheduled = new ScheduledTransfersPage(page)
    await scheduled.begin("3", "10000")
    await expect(page.getByTestId("continue-button")).toHaveText("Transferir ahora")
    await expect(page.getByTestId("schedule-button")).toHaveText("Programar para más tarde")
    await page.getByTestId("continue-button").click()
    await expect(page).toHaveURL(/\/confirm$/)
  })

  test("redirige el formulario si falta contacto o importe", async ({ page }) => {
    await page.goto("/transfer/1/schedule")
    await expect(page).toHaveURL(/\/transfer$/)
    await expect(page.getByTestId("transfer-page")).toBeVisible()
  })
})
