"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  Briefcase,
  FileText,
  User,
  BarChart2,
  CreditCard,
  Coins,
} from "lucide-react"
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
import { cn } from "@/lib/utils"

const CREDITS_REMAINING = 150
const CREDITS_TOTAL = 200
const CREDITS_PERCENT = (CREDITS_REMAINING / CREDITS_TOTAL) * 100

const mainNavItems = [
  {
    title: "Jobs",
    href: "/dashboard/jobs",
    icon: Briefcase,
  },
  {
    title: "Resume",
    href: "/dashboard/resume",
    icon: FileText,
  },
  {
    title: "Profile",
    href: "/dashboard/profile",
    icon: User,
  },
  {
    title: "Application Status",
    href: "/dashboard/application-status",
    icon: BarChart2,
  },
] as const

const footerNavItems = [
  {
    title: "Billing / Credits",
    href: "/dashboard/billing",
    icon: CreditCard,
  },
  {
    title: "Profile Settings",
    href: "/dashboard/settings",
    icon: null, // Handled customly with user initials avatar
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
          <Coins className="size-5 text-muted-foreground" />
          <span>Credits</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return (
    <div className="rounded-2xl bg-primary/10 p-4 mb-4 select-none border border-primary/15">
      <div className="mb-2">
        <span className="text-[11px] font-semibold text-muted-foreground tracking-wide">Credits remaining</span>
      </div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold text-foreground">{CREDITS_REMAINING}</span>
          <span className="text-sm font-semibold text-muted-foreground/60">/ {CREDITS_TOTAL}</span>
        </div>
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/20 text-emerald-500 dark:text-emerald-400">
          <Coins className="size-4.5 stroke-[2.5]" />
        </div>
      </div>
      <Progress value={CREDITS_PERCENT} className="w-full" />
      <div className="mt-3">
        <span className="text-[10px] text-muted-foreground font-semibold hover:underline cursor-pointer">
          Manage billing and credits
        </span>
      </div>
    </div>
  )
}

export function AppSidebar() {
  const pathname = usePathname()
  const [userInitials, setUserInitials] = useState("N")

  useEffect(() => {
    const supabase = createClient()
    
    async function fetchProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", user.id)
            .single()
          
          if (profile?.full_name) {
            const names = profile.full_name.trim().split(/\s+/)
            const initials = names.map((n: string) => n[0]).join("").toUpperCase()
            setUserInitials(initials.slice(0, 2))
          } else if (user.email) {
            setUserInitials(user.email[0].toUpperCase())
          }
        }
      } catch (e) {
        console.error("Error loading profile initials:", e)
      }
    }

    fetchProfile()
  }, [])

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === "/dashboard"
    }
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="border-b border-sidebar-border/50 py-4 px-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/dashboard" />}
              tooltip="HireDesk AI"
              className="hover:bg-transparent px-0"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-extrabold text-primary-foreground text-xs select-none">
                HA
              </div>
              <div className="grid flex-1 text-left leading-tight ml-2">
                <span className="truncate font-bold text-base text-foreground tracking-tight">HireDesk AI</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2 pt-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {mainNavItems.map((item) => {
                const active = isActive(item.href)
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={cn(
                        "relative transition-all duration-200 h-10 px-3 overflow-hidden rounded-xl",
                        active 
                          ? "bg-primary/15 text-foreground font-bold" 
                          : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50"
                      )}
                    >
                      <Icon className={cn("size-5 shrink-0", active ? "text-foreground stroke-[2.5]" : "text-muted-foreground")} />
                      <span className="tracking-tight">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-2 pb-4">
        <SidebarSeparator className="bg-sidebar-border mb-4 mx-2" />
        <SidebarGroup className="py-0">
          <SidebarGroupContent className="space-y-4">
            <SidebarCredits />
            <SidebarMenu className="gap-1.5">
              {footerNavItems.map((item) => {
                const active = isActive(item.href)
                const isProfileSettings = item.title === "Profile Settings"
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={cn(
                        "relative transition-all duration-200 h-10 px-3 overflow-hidden rounded-xl",
                        active 
                          ? "bg-primary/15 text-foreground font-bold" 
                          : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50"
                      )}
                    >
                      {isProfileSettings ? (
                        <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold font-sans shadow-xs">
                          {userInitials}
                        </div>
                      ) : (
                        Icon && <Icon className={cn("size-5 shrink-0", active ? "text-foreground stroke-[2.5]" : "text-muted-foreground")} />
                      )}
                      <span className="tracking-tight">{item.title}</span>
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
