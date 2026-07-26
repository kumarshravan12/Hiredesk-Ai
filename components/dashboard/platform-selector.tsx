"use client"

import Image from "next/image"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Platform {
  id: string
  name: string
  description: string
  logo: string
  accentColor: string
}

export const PLATFORMS: Platform[] = [
  {
    id: "Greenhouse",
    name: "Greenhouse",
    description: "Job Board",
    logo: "/platforms/greenhouse.svg",
    accentColor: "#24a47f",
  },
  {
    id: "Lever",
    name: "Lever",
    description: "Job Board",
    logo: "/platforms/lever.svg",
    accentColor: "#1a1a2e",
  },
  {
    id: "Workable",
    name: "Workable",
    description: "Job Board",
    logo: "/platforms/workable.svg",
    accentColor: "#ff6b35",
  },
  {
    id: "Wellfound",
    name: "Wellfound",
    description: "Job Board",
    logo: "/platforms/wellfound.svg",
    accentColor: "#e65c9c",
  },
]

interface PlatformSelectorProps {
  selectedPlatforms: string[]
  onTogglePlatform: (platformId: string) => void
}

export function PlatformSelector({
  selectedPlatforms,
  onTogglePlatform,
}: PlatformSelectorProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-foreground tracking-tight">
        Job Platforms
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {PLATFORMS.map((platform) => {
          const isSelected = selectedPlatforms.includes(platform.id)
          return (
            <div
              key={platform.id}
              onClick={() => onTogglePlatform(platform.id)}
              className={cn(
                "relative flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 cursor-pointer select-none transition-all duration-200 group",
                "bg-white dark:bg-zinc-950",
                isSelected
                  ? "border-[#ACF417] shadow-[0_0_20px_rgba(172,244,23,0.15)]"
                  : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700 hover:shadow-md"
              )}
            >
              {/* Logo image */}
              <div className="relative size-10 shrink-0 rounded-xl overflow-hidden shadow-sm">
                <Image
                  src={platform.logo}
                  alt={`${platform.name} logo`}
                  fill
                  className="object-cover"
                />
              </div>

              {/* Text */}
              <div className="flex flex-col min-w-0">
                <h4 className="font-bold text-[13px] text-zinc-900 dark:text-white tracking-tight leading-tight truncate">
                  {platform.name}
                </h4>
                <p className="text-[11px] text-zinc-500 mt-0.5 font-medium">
                  {platform.description}
                </p>
              </div>

              {/* Selected checkmark badge */}
              {isSelected && (
                <div className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-[#ACF417] shadow-md ring-2 ring-white dark:ring-zinc-950">
                  <Check className="size-3 stroke-[3.5] text-zinc-900" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
