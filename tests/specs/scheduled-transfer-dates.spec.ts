import { test, expect } from "@playwright/test"
import { futureScheduledDate, formatScheduledDate, isScheduledFrequency } from "../../lib/scheduled-transfers"

test("accepts an exact future calendar day", () => {
  expect(futureScheduledDate("2032-02-29", new Date("2032-02-28T12:00:00Z"))).toBe("2032-02-29T00:00:00.000Z")
})

test("rejects malformed, normalized or past calendar dates", () => {
  const now = new Date("2032-02-28T12:00:00Z")
  for (const invalid of [null, "", "2032-02-30", "2032-2-29", "2032-02-28", "2032-02-29T00:00:00Z"]) {
    expect(futureScheduledDate(invalid, now)).toBeNull()
  }
})

test("formats the selected calendar day and accepts only known frequencies", () => {
  expect(formatScheduledDate("2032-02-29T00:00:00.000Z")).toBe("29/02/2032")
  expect(isScheduledFrequency("weekly")).toBe(true)
  expect(isScheduledFrequency("toString")).toBe(false)
})
