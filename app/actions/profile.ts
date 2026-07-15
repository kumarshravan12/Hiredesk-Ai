"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateProfile(resumeId: string, data: any) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Unauthorized")
  }

  // Verify the resume belongs to the user
  const { data: resume, error: resumeError } = await supabase
    .from("resumes")
    .select("id")
    .eq("id", resumeId)
    .eq("user_id", user.id)
    .single()

  if (resumeError || !resume) {
    throw new Error("Resume not found or unauthorized")
  }

  // 1. Update personal info in profiles table
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      location: data.location,
      headline: data.headline,
      linkedin_url: data.linkedin_url,
      github_url: data.github_url,
      website: data.website,
    })
    .eq("id", user.id)

  if (profileError) {
    console.error("Profile update error:", profileError)
    throw new Error("Failed to update personal information")
  }

  // 2. Update professional_summary in resumes table
  if (data.professional_summary !== undefined) {
    const { error: summaryError } = await supabase
      .from("resumes")
      .update({ professional_summary: data.professional_summary })
      .eq("id", resumeId)

    if (summaryError) throw new Error("Failed to update professional summary")
  }

  // Helper to bulk replace related items
  const replaceRelatedItems = async (tableName: string, items: any[]) => {
    // Delete existing
    const { error: deleteError } = await supabase
      .from(tableName)
      .delete()
      .eq("resume_id", resumeId)

    if (deleteError) throw new Error(`Failed to delete existing ${tableName}`)

    // Insert new
    if (items && items.length > 0) {
      const itemsToInsert = items.map((item) => {
        const { id, ...rest } = item // Remove ID from front-end so we insert fresh
        return {
          ...rest,
          user_id: user.id,
          resume_id: resumeId,
        }
      })
      const { error: insertError } = await supabase
        .from(tableName)
        .insert(itemsToInsert)

      if (insertError) {
        console.error(`Insert error for ${tableName}:`, insertError)
        throw new Error(`Failed to insert new ${tableName}`)
      }
    }
  }

  // 2. Replace Skills
  if (data.skills) {
    await replaceRelatedItems("skills", data.skills)
  }

  // 3. Replace Work Experience
  if (data.work_experience) {
    await replaceRelatedItems("work_experience", data.work_experience)
  }

  // 4. Replace Education
  if (data.education) {
    await replaceRelatedItems("education", data.education)
  }

  // 5. Replace Projects
  if (data.projects) {
    await replaceRelatedItems("projects", data.projects)
  }

  revalidatePath("/dashboard/profile")
  
  return { success: true }
}
