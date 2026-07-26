import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AppSidebar } from "@/components/dashboard/app-sidebar"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { ResumeOnboardingModal } from "@/components/dashboard/resume-onboarding-modal"
import { DashboardBreadcrumb } from "@/components/dashboard/dashboard-breadcrumb"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data?.user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", data.user.id)
    .single()

  const hasCompletedOnboarding = profile?.onboarding_completed || false

  return (
    <SidebarProvider defaultOpen>
      <TooltipProvider delay={0}>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-card border-border px-4 shadow-xs">
            <SidebarTrigger className="-ml-1 text-foreground hover:bg-muted" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto bg-border"
            />
            <DashboardBreadcrumb />
            <div className="flex flex-1 items-center justify-end">
              <SignOutButton />
            </div>
          </header>
          <div className="flex flex-1 flex-col">{children}</div>
        </SidebarInset>
        <ResumeOnboardingModal hasCompletedOnboarding={hasCompletedOnboarding} />
      </TooltipProvider>
    </SidebarProvider>
  )
}
