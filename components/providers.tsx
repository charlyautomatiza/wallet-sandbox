"use client"

import { useEffect, useState } from "react"
import { Provider } from "react-redux"
import { store } from "@/store/store"

export function Providers({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])

  return (
    <Provider store={store}>
      {children}
      {/* Stable readiness signal: end-to-end tests wait for React, not pre-hydration HTML. */}
      {hydrated && <span hidden data-testid="wallet-ready" />}
    </Provider>
  )
}
