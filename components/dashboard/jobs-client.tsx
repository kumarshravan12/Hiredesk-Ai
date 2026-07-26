"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { AlertCircle, RefreshCw, Sparkles, FileText, ArrowRight, Clipboard, Check, Briefcase, Search, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { PlatformSelector } from "@/components/dashboard/platform-selector"
import { JobCard } from "@/components/dashboard/job-card"
import { ProfileSidebar } from "@/components/dashboard/profile-sidebar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { Job, fetchAndSyncJobs, getRecentActivities, getProfileCompleteness } from "@/app/actions/jobs"

interface JobsClientProps {
  initialCompleteness: any
  initialActivities: any[]
}

export function JobsClient({
  initialCompleteness,
  initialActivities,
}: JobsClientProps) {
  const router = useRouter()
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([
    "Greenhouse",
    "Lever",
    "Workable",
    "Wellfound",
  ])
  const [jobs, setJobs] = useState<Job[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorState, setErrorState] = useState<{
    type: "TABLE_NOT_FOUND" | "ONBOARDING_INCOMPLETE" | "GENERIC" | null
    message: string
  }>({ type: null, message: "" })

  const [completeness, setCompleteness] = useState(initialCompleteness)
  const [activities, setActivities] = useState(initialActivities)
  const [copiedSql, setCopiedSql] = useState(false)

  // ── Search filtering ──────────────────────────────────────────────────────
  const filteredJobs = useMemo(() => {
    if (!searchQuery.trim()) return jobs
    const q = searchQuery.toLowerCase()
    return jobs.filter(
      (j) =>
        j.title?.toLowerCase().includes(q) ||
        j.company?.toLowerCase().includes(q) ||
        j.location?.toLowerCase().includes(q) ||
        j.tags?.some((t: string) => t.toLowerCase().includes(q))
    )
  }, [jobs, searchQuery])

  // ── Load and sync jobs from the API/cache ────────────────────────────────
  const loadJobs = useCallback(
    async (platforms: string[], showRefreshLoader = false) => {
      if (platforms.length === 0) {
        setJobs([])
        setIsLoading(false)
        return
      }

      if (showRefreshLoader) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }

      setErrorState({ type: null, message: "" })

      try {
        const result = await fetchAndSyncJobs(platforms)

        if (!result.success) {
          if (result.errorType === "TABLE_NOT_FOUND") {
            setErrorState({ type: "TABLE_NOT_FOUND", message: result.error || "Jobs table is not created." })
          } else if (result.errorType === "ONBOARDING_INCOMPLETE") {
            setErrorState({ type: "ONBOARDING_INCOMPLETE", message: result.error || "Please complete profile onboarding first." })
          } else {
            setErrorState({ type: "GENERIC", message: result.error || "Failed to load job matches." })
            toast.error(result.error || "Failed to load jobs.")
          }
        } else {
          setJobs(result.jobs || [])
        }
      } catch (err: any) {
        console.error("Failed fetching jobs:", err)
        setErrorState({ type: "GENERIC", message: err.message || "An unexpected error occurred." })
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    []
  )

  // ── Sync sidebar details (completeness, activities) ───────────────────────
  const syncSidebars = useCallback(async () => {
    try {
      const [freshCompleteness, freshActivities] = await Promise.all([
        getProfileCompleteness(),
        getRecentActivities(),
      ])
      setCompleteness(freshCompleteness)
      setActivities(freshActivities)
    } catch (err) {
      console.error("Failed syncing sidebars:", err)
    }
  }, [])

  useEffect(() => {
    loadJobs(selectedPlatforms)
  }, [selectedPlatforms, loadJobs])

  const handleTogglePlatform = (platformId: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((p) => p !== platformId) : [...prev, platformId]
    )
  }

  const handleManualRefresh = () => {
    loadJobs(selectedPlatforms, true)
    syncSidebars()
    toast.success("Syncing latest job matches...")
  }

  const handleStatusChanged = () => {
    syncSidebars()
  }

  const copySqlToClipboard = () => {
    const sqlText = `-- Create jobs table
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    company_logo TEXT,
    location TEXT,
    salary TEXT,
    job_type TEXT,
    experience_level TEXT,
    description TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    match_score INTEGER DEFAULT 0,
    job_url TEXT NOT NULL,
    source_url TEXT,
    applied_status BOOLEAN DEFAULT false,
    saved_status BOOLEAN DEFAULT false,
    fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own jobs" ON public.jobs;
CREATE POLICY "Users can manage their own jobs" ON public.jobs 
    FOR ALL USING (auth.uid() = user_id);`

    navigator.clipboard.writeText(sqlText)
    setCopiedSql(true)
    toast.success("SQL query copied to clipboard!")
    setTimeout(() => setCopiedSql(false), 2000)
  }

  const userName = (completeness?.userName || "Applicant")
  const displayName = userName.split(" ")[0] // first name only
  const totalMatches = jobs.length
  const highMatchCount = jobs.filter((j: Job) => (j.match_score ?? 0) >= 80).length

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto pb-20 p-6 lg:p-10">

      {/* ── LEFT AREA ─────────────────────────────────────────────────────── */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-8">

        {/* 1. Welcome Banner */}
        <div className="relative w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-r from-white via-zinc-50 to-white dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 shadow-xl shadow-[#ACF417]/30 shadow-[0_0_20px_#ACF417] p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          {/* Left: greeting */}
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#ACF417]/10 text-[#5a8a00] dark:text-[#ACF417] border border-[#ACF417]/30 rounded-full text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="size-3" />
              AI Agent Active
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Welcome back, {displayName.toUpperCase()}!
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">
              We've found {isLoading ? "..." : totalMatches} new job matches for you today.
            </p>
          </div>

          {/* Right: View Analytics button */}
          <Button
            variant="default"
            className="shrink-0 rounded-xl bg-[#ACF417] text-white hover:bg-[#9fbf0e] font-semibold text-sm h-10 px-6 shadow-md transition-transform transform hover:scale-105"
          >
            View Analytics
          </Button>
        </div>

        {/* 2. Header: Title + Sync button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Jobs
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium mt-1">
              AI-matched opportunities across top job boards.
            </p>
          </div>

          <Button
            onClick={handleManualRefresh}
            disabled={isLoading || isRefreshing}
            variant="outline"
            className="rounded-xl border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-bold text-sm h-11 px-5 shadow-sm"
          >
            <RefreshCw className={`size-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Syncing..." : "Sync Jobs"}
          </Button>
        </div>

        {/* 3. Platform Selector */}
        <PlatformSelector
          selectedPlatforms={selectedPlatforms}
          onTogglePlatform={handleTogglePlatform}
        />

        {/* 4. Jobs section: search + results */}
        <div className="space-y-5">
          {/* Section header with search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
                Top Job Matches
              </h3>
              {!isLoading && !errorState.type && (
                <span className="text-xs font-semibold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                  {filteredJobs.length}{searchQuery ? ` of ${jobs.length}` : ""} jobs
                </span>
              )}
            </div>

            {/* Search input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, companies..."
                className="pl-9 pr-9 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ACF417]/40 focus:border-[#ACF417]/60 w-64 transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* ── LOADING SKELETON ── */}
          {isLoading && !isRefreshing && (
            <div className="flex flex-col gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-5 animate-pulse">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 w-full">
                      <Skeleton className="size-11 rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                      <div className="space-y-2 w-3/4">
                        <Skeleton className="h-4 w-5/6 bg-zinc-100 dark:bg-zinc-800 rounded" />
                        <Skeleton className="h-3 w-1/3 bg-zinc-100 dark:bg-zinc-800 rounded" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-14 rounded-full bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Skeleton className="h-3 w-3/4 bg-zinc-100 dark:bg-zinc-800 rounded" />
                    <Skeleton className="h-3 w-2/3 bg-zinc-100 dark:bg-zinc-800 rounded" />
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-2 w-full rounded bg-zinc-100 dark:bg-zinc-800" />
                    <Skeleton className="h-2 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800" />
                    <Skeleton className="h-2 w-3/5 rounded bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                  <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
                    <Skeleton className="h-10 flex-1 rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                    <Skeleton className="h-10 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── ERROR: TABLE NOT FOUND ── */}
          {!isLoading && errorState.type === "TABLE_NOT_FOUND" && (
            <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 p-8 text-center space-y-5 max-w-xl mx-auto shadow-sm">
              <div className="size-14 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto border border-red-200 dark:border-red-800">
                <AlertCircle className="size-7 text-red-500" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold tracking-tight text-red-600 dark:text-red-400">Jobs table missing</h4>
                <p className="text-xs text-red-500/80 dark:text-red-400/70 leading-relaxed max-w-md mx-auto">
                  The <code className="font-mono bg-red-100 dark:bg-red-900/40 px-1 rounded">jobs</code> table hasn't been created in your Supabase project yet.
                </p>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 p-4 rounded-xl text-left max-w-md mx-auto overflow-x-auto font-mono text-[10px] text-zinc-500 dark:text-zinc-400 max-h-36">
                <pre>{`CREATE TABLE IF NOT EXISTS public.jobs (\n  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  user_id UUID REFERENCES auth.users(id),\n  platform TEXT NOT NULL,\n  title TEXT NOT NULL,\n  company TEXT NOT NULL,\n  ...`}</pre>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button
                  onClick={copySqlToClipboard}
                  variant="outline"
                  className="w-full sm:w-auto rounded-xl border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-bold h-10 px-5"
                >
                  {copiedSql ? <><Check className="size-3.5 mr-1.5 text-emerald-500" />Copied!</> : <><Clipboard className="size-3.5 mr-1.5" />Copy SQL</>}
                </Button>
                <Button onClick={() => loadJobs(selectedPlatforms)} className="w-full sm:w-auto bg-[#ACF417] hover:bg-[#9de010] text-zinc-900 text-xs font-bold h-10 px-5 rounded-xl shadow-sm">
                  Retry Connection
                </Button>
              </div>
            </div>
          )}

          {/* ── ERROR: ONBOARDING INCOMPLETE ── */}
          {!isLoading && errorState.type === "ONBOARDING_INCOMPLETE" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-10 text-center space-y-5 max-w-lg mx-auto shadow-sm">
              <div className="size-16 rounded-2xl bg-[#ACF417]/10 flex items-center justify-center mx-auto border border-[#ACF417]/20">
                <FileText className="size-7 text-[#7ab800]" />
              </div>
              <div className="space-y-2">
                <h4 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Complete your profile first</h4>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-sm mx-auto">
                  Upload your resume so our AI agent can start matching you with relevant roles.
                </p>
              </div>
              <Button
                onClick={() => router.push("/dashboard/resume")}
                className="bg-[#ACF417] hover:bg-[#9de010] text-zinc-900 text-sm font-extrabold h-11 px-7 rounded-xl shadow-sm active:scale-[0.98] transition-all"
              >
                Upload Resume
                <ArrowRight className="size-4 ml-2" />
              </Button>
            </div>
          )}

          {/* ── ERROR: GENERIC ── */}
          {!isLoading && errorState.type === "GENERIC" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-10 text-center space-y-5 max-w-lg mx-auto shadow-sm">
              <div className="size-14 rounded-2xl bg-red-50 dark:bg-red-950/20 flex items-center justify-center mx-auto border border-red-200 dark:border-red-900/40">
                <AlertCircle className="size-6 text-red-500" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-zinc-900 dark:text-white">Failed to sync jobs</h4>
                <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">{errorState.message}</p>
              </div>
              <Button
                onClick={() => loadJobs(selectedPlatforms)}
                variant="outline"
                className="rounded-xl border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-sm font-bold h-10 px-6"
              >
                Try Again
              </Button>
            </div>
          )}

          {/* ── SEARCH EMPTY STATE ── */}
          {!isLoading && !errorState.type && jobs.length > 0 && filteredJobs.length === 0 && (
            <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-14 text-center space-y-3">
              <Search className="size-8 text-zinc-300 dark:text-zinc-600 mx-auto" />
              <h4 className="font-bold text-zinc-900 dark:text-white">No results for "{searchQuery}"</h4>
              <p className="text-sm text-zinc-400">Try a different keyword or clear the search.</p>
              <Button variant="ghost" onClick={() => setSearchQuery("")} className="text-sm text-[#7ab800] hover:text-[#ACF417] font-semibold">
                Clear search
              </Button>
            </div>
          )}

          {/* ── EMPTY STATE (no jobs at all) ── */}
          {!isLoading && !errorState.type && jobs.length === 0 && (
            <div className="rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-16 text-center space-y-4">
              <div className="size-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center mx-auto border border-zinc-200 dark:border-zinc-800">
                <Briefcase className="size-7 text-zinc-400 dark:text-zinc-500" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">No jobs found</h4>
                <p className="text-sm text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  We couldn't find matching jobs on the selected platforms. Try updating your profile or selecting different platforms.
                </p>
              </div>
              <Button onClick={handleManualRefresh} variant="outline" className="rounded-xl border-zinc-200 dark:border-zinc-700 text-sm font-bold h-10 px-6">
                <RefreshCw className="size-3.5 mr-2" />
                Refresh
              </Button>
            </div>
          )}

          {/* ── JOBS LIST ── */}
          {!isLoading && !errorState.type && filteredJobs.length > 0 && (
            <div className="flex flex-col gap-4">
              {filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onStatusChange={handleStatusChanged}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT SIDEBAR (sticky) ───────────────────────────────────────── */}
      <div className="lg:col-span-4 xl:col-span-3 pt-8 lg:pl-4">
        <div className="lg:sticky lg:top-6 space-y-6">
          <ProfileSidebar
            completeness={completeness}
            activities={activities}
          />
        </div>
      </div>
    </div>
  )
}
