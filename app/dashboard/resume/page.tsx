import { createClient } from "@/lib/supabase/server"
import ResumeClient from "@/components/dashboard/resume-client"

export default async function ResumePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: resumes } = await supabase
    .from("resumes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  return <ResumeClient initialResumes={resumes || []} />
}
