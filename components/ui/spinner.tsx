import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { Loading03Icon } from "@hugeicons/core-free-icons"

function Spinner({ className, strokeWidth = 2, ...props }: React.ComponentProps<"svg">) {
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <HugeiconsIcon icon={Loading03Icon} strokeWidth={Number(strokeWidth)} data-slot="spinner" role="status" aria-label="Loading" className={cn("size-4 animate-spin", className)} {...(props as any)} />
  )
}

export { Spinner }
