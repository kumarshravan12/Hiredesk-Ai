import React from "react"
import { cn } from "@/lib/utils"

export function Logo({ className }: { className?: string }) {
  return (
    <div 
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-500 font-bold text-primary-foreground text-sm shadow-lg shadow-primary/20",
        className
      )}
    >
      HA
    </div>
  )
}
