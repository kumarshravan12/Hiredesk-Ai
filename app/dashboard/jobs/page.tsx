import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getProfileCompleteness, getRecentActivities } from "@/app/actions/jobs"
import { JobsClient } from "@/components/dashboard/jobs-client"

export default async function JobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Load initial dashboard details in parallel server-side
  const [completeness, activities] = await Promise.all([
    getProfileCompleteness(),
    getRecentActivities(),
  ])

  return (
    <JobsClient
      initialCompleteness={completeness}
      initialActivities={activities || []}
    />
  )
}
