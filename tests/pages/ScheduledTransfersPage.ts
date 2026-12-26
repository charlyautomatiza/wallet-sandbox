import { expect, type Page } from "@playwright/test"

export class ScheduledTransfersPage {
  constructor(private readonly page: Page) {}

  async begin(contactId = "1", amount = "15000") {
    await this.page.getByTestId("transfer-button").click()
    await this.page.getByTestId(`contact-item-${contactId}`).click()
    await this.page.getByTestId("send-money-button").click()
    await this.page.getByTestId("amount-input").fill(amount)
  }

  async create() {
    await this.begin()
    await this.page.getByTestId("schedule-button").click()
    await expect(this.page.getByTestId("schedule-title")).toBeVisible()
    const datePicker = this.page.getByTestId("date-picker")
    const date = await datePicker.getAttribute("min")
    if (!date) throw new Error("Schedule form must expose its minimum date")
    await datePicker.fill(date)
    await this.page.getByTestId("frequency-select").selectOption("once")
    await this.page.getByTestId("reason-select").selectOption("Alquiler")
    await this.page.getByTestId("comment-input").fill("Test fixture")
    await this.page.getByTestId("schedule-transfer-button").click()
    await expect(this.page).toHaveURL(/\/schedule\/success$/)
    await expect(this.page.getByTestId("success-title")).toContainText("Transferencia programada con éxito")
    return date
  }

  async viewList() {
    await this.page.getByTestId("view-scheduled-button").click()
    await expect(this.page.getByTestId("page-title")).toHaveText("Transferencias programadas")
  }

  get transfers() {
    return this.page.getByTestId(/^transfer-item-/)
  }

  async updateAmount(amount: string) {
    await this.transfers.getByRole("button", { name: /Editar transferencia/ }).click()
    await this.page.getByTestId("edit-amount-input").fill(amount)
    await this.page.getByTestId("save-changes-button").click()
    await expect(this.page.getByTestId("edit-modal")).toBeHidden()
  }
}
