import { createClient } from "@/lib/supabase/server"
import { ProfileForm } from "@/components/dashboard/profile-form"

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  // Fetch user profile data
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  // Fetch all related resume data
  const { data: resumes } = await supabase
    .from("resumes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)

  const resumeId = resumes?.[0]?.id

  let initialData: Record<string, any> = { profile: profile || {}, resumes: resumes || [] }

  if (resumeId) {
    const [exp, edu, skills, projects] = await Promise.all([
      supabase.from("work_experience").select("*").eq("resume_id", resumeId),
      supabase.from("education").select("*").eq("resume_id", resumeId),
      supabase.from("skills").select("*").eq("resume_id", resumeId),
      supabase.from("projects").select("*").eq("resume_id", resumeId)
    ])
    
    initialData = {
      ...initialData,
      work_experience: exp.data || [],
      education: edu.data || [],
      skills: skills.data || [],
      projects: projects.data || []
    }
  }

  return (
    <div className="flex-1 p-6 lg:p-10 space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-muted-foreground">
          Manage your extracted resume information here.
        </p>
      </div>
      <ProfileForm initialData={initialData} />
    </div>
  )
}
