"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "")

// Helper for generating content with retry on 429 errors
async function generateContentWithRetry(model: any, prompt: string, maxRetries = 3): Promise<any> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await model.generateContent(prompt)
    } catch (error: any) {
      if (error.status === 429 && i < maxRetries - 1) {
        let delay = 8000
        const retryInfo = error.errorDetails?.find((d: any) => d['@type'] === 'type.googleapis.com/google.rpc.RetryInfo')
        if (retryInfo?.retryDelay) {
          delay = (parseInt(retryInfo.retryDelay) || 8) * 1000
        }
        console.warn(`[Gemini] Rate limit hit (429). Retrying in ${delay}ms...`)
        await new Promise(resolve => setTimeout(resolve, delay))
      } else {
        throw error
      }
    }
  }
}

// Type helper for Jobs
export interface Job {
  id: string
  user_id: string
  platform: string
  title: string
  company: string
  company_logo: string | null
  location: string | null
  salary: string | null
  job_type: string | null
  experience_level: string | null
  description: string | null
  tags: string[]
  match_score: number
  job_url: string
  source_url: string | null
  applied_status: boolean
  saved_status: boolean
  fetched_at: string
  created_at: string
}

// 1. Fetch User Profile Details from DB
async function getUserProfileDetails(userId: string) {
  const supabase = await createClient()

  // Fetch base profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single()

  // Fetch latest resume to link related tables
  const { data: resumes } = await supabase
    .from("resumes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)

  const resumeId = resumes?.[0]?.id

  let skills: any[] = []
  let experience: any[] = []
  let education: any[] = []
  let projects: any[] = []

  if (resumeId) {
    const [skillsRes, expRes, eduRes, projRes] = await Promise.all([
      supabase.from("skills").select("*").eq("resume_id", resumeId),
      supabase.from("work_experience").select("*").eq("resume_id", resumeId),
      supabase.from("education").select("*").eq("resume_id", resumeId),
      supabase.from("projects").select("*").eq("resume_id", resumeId)
    ])

    skills = skillsRes.data || []
    experience = expRes.data || []
    education = eduRes.data || []
    projects = projRes.data || []
  }

  return {
    profile: profile || {},
    resume: resumes?.[0] || {},
    skills,
    experience,
    education,
    projects
  }
}

// 2. Fetch from Google Search API via SerpApi
async function searchGoogle(query: string, apiKey: string) {
  try {
    const res = await fetch(`https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&api_key=${apiKey}&num=8`)
    
    if (!res.ok) {
      console.error(`SerpApi error: ${res.status} ${res.statusText}`)
      return []
    }
    
    const data = await res.json()
    // Map SerpApi organic results to the format expected by our parser
    return (data.organic_results || []).map((r: any) => ({
      title: r.title,
      url: r.link,
      description: r.snippet
    }))
  } catch (error) {
    console.error("SerpApi fetch error:", error)
    return []
  }
}

// 3. Use Gemini to Score and Parse search results
async function parseAndScoreJobs(
  profileData: any,
  rawResults: any[],
  platformName: string
): Promise<Partial<Job>[]> {
  if (rawResults.length === 0) return []

  const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" })
  
  const formattedProfile = {
    role: profileData.profile.headline || (profileData.experience?.[0]?.job_title) || "Software Engineer",
    location: profileData.profile.location || "Remote",
    skills: profileData.skills.map((s: any) => s.skill_name),
    experience: profileData.experience.map((e: any) => `${e.job_title} at ${e.company_name} (${e.duration || ""})`),
    summary: profileData.resume.professional_summary || ""
  }

  const prompt = `
    You are an expert recruitment system parsing web search results into clean job listings.
    
    User Profile Summary:
    - Preferred Role: ${formattedProfile.role}
    - Preferred Location: ${formattedProfile.location}
    - Key Skills: ${formattedProfile.skills.join(", ")}
    - Experience: ${formattedProfile.experience.join(" | ")}
    - Summary: ${formattedProfile.summary}

    Platform: ${platformName}

    I will provide you with a JSON array of search results containing "title", "url", and "description".
    Your job is to parse these search results, verify if they look like actual job postings, and map them to clean job details.
    
    You must calculate a "match_score" (0 to 100) indicating how well the job description and title align with the User's Profile Summary.
    
    Return a JSON object containing a "jobs" array. Each object in "jobs" must match this schema:
    {
      "title": "string (cleaned job title, e.g., 'Senior Frontend Engineer')",
      "company": "string (parsed company name, e.g., 'Vercel')",
      "company_domain": "string (best guess company website domain, e.g., 'vercel.com', used to retrieve company logo)",
      "location": "string (parsed job location, e.g., 'San Francisco, CA' or 'Remote')",
      "salary": "string (parsed salary info, e.g., '$140k - $170k' or 'Not disclosed')",
      "job_type": "string (e.g., 'Remote', 'Hybrid', 'On-site', 'Full-time', 'Contract')",
      "experience_level": "string (e.g., 'Junior', 'Mid-level', 'Senior', 'Lead')",
      "tags": ["string", "string"] (up to 4 tags, e.g., ['React', 'Next.js', 'TypeScript', 'Remote']),
      "match_score": number (integer between 0 and 100),
      "description": "string (2-3 sentences summarizing the role and requirements from the snippet)"
    }

    Strictly return JSON. No markdown wrappers or backticks.

    Search Results:
    ${JSON.stringify(rawResults.map((r, i) => ({ index: i, title: r.title, url: r.url, description: r.description })), null, 2)}
  `

  try {
    const result = await generateContentWithRetry(model, prompt)
    const text = result.response.text()
    
    // Clean up Markdown formatting
    const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim()
    const parsed = JSON.parse(cleanedText)
    const parsedJobs = parsed.jobs || []

    return parsedJobs.map((job: any, index: number) => {
      const originalResult = rawResults[index] || rawResults[0]
      const companyDomain = job.company_domain || `${job.company?.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`
      
      return {
        platform: platformName,
        title: job.title || originalResult.title,
        company: job.company || "Unknown Company",
        company_logo: companyDomain ? `https://www.google.com/s2/favicons?sz=128&domain=${companyDomain}` : null,
        location: job.location || "Remote",
        salary: job.salary || "Not disclosed",
        job_type: job.job_type || "Full-time",
        experience_level: job.experience_level || "Mid-level",
        description: job.description || originalResult.description,
        tags: job.tags || [],
        match_score: job.match_score || 50,
        job_url: originalResult.url,
        source_url: originalResult.url,
        applied_status: false,
        saved_status: false,
        fetched_at: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error(`Error parsing jobs for ${platformName} with Gemini:`, error)
    return []
  }
}

// 4. Generate Personalized Mock Jobs with Gemini
async function generateMockJobs(profileData: any, platform: string): Promise<Partial<Job>[]> {
  const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" })

  const formattedProfile = {
    role: profileData.profile.headline || (profileData.experience?.[0]?.job_title) || "Software Engineer",
    location: profileData.profile.location || "Remote",
    skills: profileData.skills.map((s: any) => s.skill_name),
    experience: profileData.experience.map((e: any) => `${e.job_title} at ${e.company_name} (${e.duration || ""})`),
    summary: profileData.resume.professional_summary || ""
  }

  const prompt = `
    You are an AI assistant generating high-quality mock job search results for demonstration purposes.
    The jobs should be highly tailored to the user's profile:
    - Preferred Role: ${formattedProfile.role}
    - Location: ${formattedProfile.location}
    - Skills: ${formattedProfile.skills.join(", ")}
    - Experience: ${formattedProfile.experience.join(" | ")}

    Platform to generate jobs for: ${platform} (e.g. Greenhouse, Lever, Workable, Wellfound)

    Generate 3 realistic jobs. Return a JSON object with a "jobs" array. Each job must have:
    {
      "title": "string (job title)",
      "company": "string (company name)",
      "company_domain": "string (company domain, e.g. vercel.com)",
      "location": "string (e.g. Remote, San Francisco, CA)",
      "salary": "string (e.g. $130k - $160k)",
      "job_type": "string (e.g. Full-time, Remote)",
      "experience_level": "string (e.g. Senior, Mid-level)",
      "tags": ["string", "string"] (up to 4 tech stack tags),
      "match_score": number (integer between 75 and 98),
      "description": "string (2-3 sentences describing the role)",
      "job_url": "string (realistic mock job URL on the platform, e.g. https://boards.greenhouse.io/${platform.toLowerCase()}/jobs/123)"
    }

    Strictly return JSON, no markdown backticks.
  `

  try {
    const result = await generateContentWithRetry(model, prompt)
    const text = result.response.text()
    const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim()
    const parsed = JSON.parse(cleanedText)
    const jobs = parsed.jobs || []

    return jobs.map((job: any) => ({
      platform,
      title: job.title,
      company: job.company,
      company_logo: job.company_domain ? `https://www.google.com/s2/favicons?sz=128&domain=${job.company_domain}` : null,
      location: job.location,
      salary: job.salary,
      job_type: job.job_type,
      experience_level: job.experience_level,
      description: job.description,
      tags: job.tags || [],
      match_score: job.match_score,
      job_url: job.job_url,
      source_url: job.job_url,
      applied_status: false,
      saved_status: false,
      fetched_at: new Date().toISOString()
    }))
  } catch (error) {
    console.error(`Failed to generate mock jobs for ${platform}:`, error)
    return []
  }
}

// Check if jobs table exists, returning false if it doesn't
async function checkTableExists(supabase: any) {
  try {
    const { error } = await supabase.from("jobs").select("id").limit(1)
    if (error) {
      if (error.code === "42P01" || (error.message && error.message.includes("Could not find the table"))) {
        return false
      }
      // If it's another error, we might still want to return true and let the main query handle it
    }
    return true
  } catch {
    return false
  }
}

// 5. Main Fetch and Sync Jobs Server Action
export async function fetchAndSyncJobs(platforms: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: "Unauthorized" }
  }

  // Check if jobs table exists in Supabase
  const isDbReady = await checkTableExists(supabase)
  if (!isDbReady) {
    return { 
      success: false, 
      errorType: "TABLE_NOT_FOUND", 
      error: "The database 'jobs' table does not exist. Please run the SQL migration script." 
    }
  }

  try {
    // Check cache: Fetch all jobs for this user in selected platforms
    const { data: cachedJobs, error: fetchCacheError } = await supabase
      .from("jobs")
      .select("*")
      .eq("user_id", user.id)
      .in("platform", platforms)

    if (fetchCacheError) {
      throw fetchCacheError
    }

    const now = new Date()
    const cacheDurationLimit = 6 * 60 * 60 * 1000 // 6 hours in ms

    // Check if we have recent jobs (fetched within last 6 hours)
    const hasRecentCache = cachedJobs && cachedJobs.length > 0 && cachedJobs.every(job => {
      const fetchedTime = new Date(job.fetched_at)
      return (now.getTime() - fetchedTime.getTime()) < cacheDurationLimit
    })

    if (hasRecentCache && cachedJobs.length >= (platforms.length * 2)) {
      console.log("Cache Hit: Utilizing cached database jobs.")
      return { success: true, jobs: cachedJobs as Job[] }
    }

    console.log("Cache Miss: Refreshing jobs from APIs/Generators.")
    
    // Fetch profile to generate queries
    const profileDetails = await getUserProfileDetails(user.id)
    
    // If onboarding is not completed, prompt profile creation
    if (!profileDetails.profile.onboarding_completed) {
      return { 
        success: false, 
        errorType: "ONBOARDING_INCOMPLETE", 
        error: "Please complete your profile or upload a resume first." 
      }
    }

    const role = profileDetails.profile.headline || (profileDetails.experience?.[0]?.job_title) || "Software Engineer"
    const location = profileDetails.profile.location || "Remote"
    const keySkills = profileDetails.skills.slice(0, 3).map(s => s.skill_name).join(" ")
    const searchQueryTerms = `${role} ${location} ${keySkills}`.trim()

    const hasGoogleKey = !!process.env.GOOGLE_JOB_API_KEY
    const newJobsToInsert: any[] = []

    for (const platform of platforms) {
      let platformJobs: Partial<Job>[] = []

      if (hasGoogleKey) {
        // Build query site: greenhouse.io/jobs React Frontend Developer Remote
        const platformDomain = getPlatformDomain(platform)
        const query = `site:${platformDomain} ${searchQueryTerms}`
        
        console.log(`Running Google Search: "${query}"`)
        const searchResults = await searchGoogle(query, process.env.GOOGLE_JOB_API_KEY!)
        
        if (searchResults && searchResults.length > 0) {
          platformJobs = await parseAndScoreJobs(profileDetails, searchResults, platform)
        }
      }

      // If no Google Key is set or search returns nothing, generate beautiful mock jobs tailored to the user profile
      if (platformJobs.length === 0) {
        console.log(`Generating Tailwind-tailored Mock Jobs for platform: ${platform}`)
        platformJobs = await generateMockJobs(profileDetails, platform)
      }

      newJobsToInsert.push(...platformJobs)
    }

    if (newJobsToInsert.length > 0) {
      // Keep existing saved or applied jobs for this user
      const { data: savedOrAppliedJobs } = await supabase
        .from("jobs")
        .select("job_url, saved_status, applied_status")
        .eq("user_id", user.id)

      const savedUrlMap = new Map<string, { saved: boolean, applied: boolean }>()
      savedOrAppliedJobs?.forEach(j => {
        if (j.saved_status || j.applied_status) {
          savedUrlMap.set(j.job_url, { saved: j.saved_status, applied: j.applied_status })
        }
      })

      // Delete unsaved jobs in the selected platforms for this user
      await supabase
        .from("jobs")
        .delete()
        .eq("user_id", user.id)
        .eq("saved_status", false)
        .eq("applied_status", false)
        .in("platform", platforms)

      // Map user_id to new jobs and respect existing saved/applied states
      const jobsToSave = newJobsToInsert.map(job => {
        const cachedState = savedUrlMap.get(job.job_url)
        return {
          ...job,
          user_id: user.id,
          saved_status: cachedState?.saved || false,
          applied_status: cachedState?.applied || false,
        }
      })

      // Insert new jobs (avoid duplicate key issues if same URL exists by inserting/upserting or doing simple insert after delete)
      const { error: insertError } = await supabase
        .from("jobs")
        .insert(jobsToSave)

      if (insertError) {
        console.error("Failed to insert synced jobs:", insertError)
        throw insertError
      }
    }

    // Retrieve fresh combined jobs list from Supabase
    const { data: finalJobs } = await supabase
      .from("jobs")
      .select("*")
      .eq("user_id", user.id)
      .order("match_score", { ascending: false })

    revalidatePath("/dashboard/jobs")
    return { success: true, jobs: (finalJobs || []) as Job[] }

  } catch (error: any) {
    console.error("Job fetching synchronization error:", error)
    return { success: false, error: error.message || "An unexpected error occurred during job sync." }
  }
}

// Platform helper domain converter
function getPlatformDomain(platform: string): string {
  switch (platform.toLowerCase()) {
    case "greenhouse": return "greenhouse.io/jobs"
    case "lever": return "lever.co"
    case "workable": return "workable.com/jobs"
    case "wellfound": return "wellfound.com/jobs"
    default: return "greenhouse.io/jobs"
  }
}

// 6. Action to Toggle Saved Job Status
export async function toggleSaveJob(jobId: string, savedStatus: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error("Unauthorized")

  const { error } = await supabase
    .from("jobs")
    .update({ saved_status: savedStatus, fetched_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("user_id", user.id)

  if (error) {
    console.error("Error toggling saved status:", error)
    throw new Error("Failed to save job status.")
  }

  revalidatePath("/dashboard/jobs")
  return { success: true }
}

// 7. Action to Toggle Applied Job Status
export async function toggleApplyJob(jobId: string, appliedStatus: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error("Unauthorized")

  const { error } = await supabase
    .from("jobs")
    .update({ applied_status: appliedStatus })
    .eq("id", jobId)
    .eq("user_id", user.id)

  if (error) {
    console.error("Error toggling applied status:", error)
    throw new Error("Failed to update application status.")
  }

  revalidatePath("/dashboard/jobs")
  return { success: true }
}

// 8. Action to Retrieve Profile Completeness Server-side
export async function getProfileCompleteness() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const profileData = await getUserProfileDetails(user.id)
  
  const scores = {
    personal: 0,
    summary: 0,
    skills: 0,
    experience: 0,
    education: 0,
    projects: 0
  }

  const p = profileData.profile
  let pCount = 0
  if (p.full_name) pCount++
  if (p.email) pCount++
  if (p.phone) pCount++
  if (p.location) pCount++
  if (p.headline) pCount++
  scores.personal = Math.round((pCount / 5) * 100)

  scores.summary = (profileData.resume?.professional_summary && profileData.resume.professional_summary.length > 20) ? 100 : 0
  scores.skills = (profileData.skills && profileData.skills.length > 0) ? 100 : 0
  scores.experience = (profileData.experience && profileData.experience.length > 0) ? 100 : 0
  scores.education = (profileData.education && profileData.education.length > 0) ? 100 : 0
  scores.projects = (profileData.projects && profileData.projects.length > 0) ? 100 : 0

  const totalScore = Math.round(
    (scores.personal + scores.summary + scores.skills + scores.experience + scores.education + scores.projects) / 6
  )

  return { scores, totalScore, userName: p.full_name || "Applicant" }
}

// 9. Action to Retrieve Recent Activity
export async function getRecentActivities() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return []

  try {
    const activities: { id: string; type: string; text: string; time: string }[] = []

    // Fetch profile update time
    const { data: profile } = await supabase
      .from("profiles")
      .select("updated_at, created_at")
      .eq("id", user.id)
      .single()

    if (profile) {
      activities.push({
        id: "profile_updated",
        type: "profile",
        text: "Completed profile details updating",
        time: profile.updated_at || profile.created_at
      })
    }

    // Fetch saved/applied jobs
    const { data: activeJobs } = await supabase
      .from("jobs")
      .select("id, title, company, saved_status, applied_status, fetched_at")
      .eq("user_id", user.id)
      .or("saved_status.eq.true,applied_status.eq.true")
      .order("fetched_at", { ascending: false })
      .limit(5)

    if (activeJobs) {
      activeJobs.forEach(job => {
        if (job.applied_status) {
          activities.push({
            id: `applied_${job.id}`,
            type: "apply",
            text: `Applied to ${job.title} at ${job.company}`,
            time: job.fetched_at
          })
        } else if (job.saved_status) {
          activities.push({
            id: `saved_${job.id}`,
            type: "save",
            text: `Saved job listing for ${job.title} at ${job.company}`,
            time: job.fetched_at
          })
        }
      })
    }

    // Sort combined activities by date descending
    return activities
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 5)

  } catch (error) {
    console.error("Error retrieving recent activities:", error)
    return []
  }
}
