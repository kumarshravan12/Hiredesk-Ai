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
    <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-3 shadow-sm backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-full bg-sidebar-primary/20">
            <HugeiconsIcon
              icon={Coins01Icon}
              strokeWidth={2}
              className="size-3.5 text-sidebar-primary"
            />
          </div>
          <span className="text-xs font-medium">Credits</span>
        </div>
        <span className="text-xs font-semibold tabular-nums text-foreground">
          {CREDITS_REMAINING} left
        </span>
      </div>
      <Progress value={CREDITS_PERCENT} className="h-1.5" />
      <div className="mt-2 flex w-full items-center justify-between">
        <span className="text-[10px] text-muted-foreground font-medium">
          {CREDITS_USED} used
        </span>
        <span className="text-[10px] text-muted-foreground font-medium">
          {CREDITS_TOTAL} total
        </span>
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
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
                <span className="text-xs font-bold">AI</span>
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate font-semibold">Hiredesk AI</span>
                <span className="truncate text-xs text-muted-foreground">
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
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive(item.href)}
                    tooltip={item.title}
                    render={<Link href={item.href} />}
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarGroup className="py-0">
          <SidebarGroupContent className="space-y-2">
            <SidebarCredits />
            <SidebarMenu>
              {footerNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive(item.href)}
                    tooltip={item.title}
                    render={<Link href={item.href} />}
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
