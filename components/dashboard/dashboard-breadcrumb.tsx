"use client"

import { usePathname } from "next/navigation"

export function DashboardBreadcrumb() {
  const pathname = usePathname()
  const segment = pathname.split("/").pop() || "Dashboard"
  const formatted = segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

  return (
    <span className="text-sm font-semibold text-black tracking-tight select-none">
      {formatted}
    </span>
  )
}
