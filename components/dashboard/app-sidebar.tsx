"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Briefcase01Icon,
  Coins01Icon,
  CreditCardIcon,
  File01Icon,
  Settings01Icon,
  TaskDaily01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import { Progress } from "@/components/ui/progress"
import { Logo } from "@/components/ui/logo"
import { cn } from "@/lib/utils"

const CREDITS_USED = 150
const CREDITS_TOTAL = 200
const CREDITS_REMAINING = CREDITS_TOTAL - CREDITS_USED
const CREDITS_PERCENT = (CREDITS_USED / CREDITS_TOTAL) * 100

const mainNavItems = [
  {
    title: "Jobs",
    href: "/dashboard/jobs",
    icon: Briefcase01Icon,
  },
  {
    title: "Resume",
    href: "/dashboard/resume",
    icon: File01Icon,
  },
  {
    title: "Profile",
    href: "/dashboard/profile",
    icon: UserIcon,
  },
  {
    title: "Application Status",
    href: "/dashboard/application-status",
    icon: TaskDaily01Icon,
  },
] as const

const footerNavItems = [
  {
    title: "Billing / Credits",
    href: "/dashboard/billing",
    icon: CreditCardIcon,
  },
  {
    title: "Profile Settings",
    href: "/dashboard/settings",
    icon: Settings01Icon,
  },
] as const

function SidebarCredits() {
  const { state } = useSidebar()
  const isCollapsed = state === "collapsed"

  if (isCollapsed) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={`${CREDITS_REMAINING} credits remaining`}
          render={<Link href="/dashboard/billing" />}
        >
          <HugeiconsIcon icon={Coins01Icon} strokeWidth={2} />
          <span>Credits</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return (
    <div className="rounded-xl border border-emerald-500/15 bg-gradient-to-br from-emerald-500/10 to-emerald-500/0 p-4 shadow-md backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 shadow-inner">
            <HugeiconsIcon
              icon={Coins01Icon}
              strokeWidth={2}
              className="size-3.5 text-primary"
            />
          </div>
          <span className="text-xs font-semibold tracking-wide">Credits remaining</span>
        </div>
        <span className="text-xs font-bold tabular-nums text-primary">
          {CREDITS_REMAINING} left
        </span>
      </div>
      <Progress value={CREDITS_PERCENT} className="h-2 bg-zinc-800/50" />
      <div className="mt-2.5 flex w-full items-center justify-between text-[10px] text-muted-foreground font-semibold">
        <span>{CREDITS_USED} used</span>
        <span>{CREDITS_TOTAL} total</span>
      </div>
    </div>
  )
}

export function AppSidebar() {
  const pathname = usePathname()

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === "/dashboard"
    }
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/dashboard" />}
              tooltip="Hiredesk AI"
              className="hover:bg-transparent"
            >
              <Logo className="size-8 shrink-0" />
              <div className="grid flex-1 text-left leading-tight ml-1.5">
                <span className="truncate font-extrabold text-lg tracking-tight bg-gradient-to-r from-primary to-emerald-400 bg-clip-text text-transparent">Hiredesk AI</span>
                <span className="truncate text-[10px] tracking-widest uppercase font-bold text-muted-foreground">
                  Dashboard
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {mainNavItems.map((item) => {
                const active = isActive(item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={cn(
                        "relative transition-all duration-200 h-10 px-3",
                        active 
                          ? "bg-gradient-to-r from-primary/10 to-primary/0 text-primary font-semibold border-l-2 border-primary rounded-l-none pl-3" 
                          : "text-muted-foreground hover:text-foreground hover:bg-zinc-900/30"
                      )}
                    >
                      <HugeiconsIcon icon={item.icon} strokeWidth={2} className={cn("size-4", active && "text-primary")} />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator className="bg-zinc-800/40" />
        <SidebarGroup className="py-2">
          <SidebarGroupContent className="space-y-4">
            <SidebarCredits />
            <SidebarMenu className="gap-1">
              {footerNavItems.map((item) => {
                const active = isActive(item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={cn(
                        "relative transition-all duration-200 h-10 px-3",
                        active 
                          ? "bg-gradient-to-r from-primary/10 to-primary/0 text-primary font-semibold border-l-2 border-primary rounded-l-none pl-3" 
                          : "text-muted-foreground hover:text-foreground hover:bg-zinc-900/30"
                      )}
                    >
                      <HugeiconsIcon icon={item.icon} strokeWidth={2} className={cn("size-4", active && "text-primary")} />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
