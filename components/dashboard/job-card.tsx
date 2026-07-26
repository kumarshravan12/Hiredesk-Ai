"use client"

import { useState } from "react"
import { Bookmark, MapPin, Briefcase, Wifi, Clock, PencilLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Job, toggleSaveJob, toggleApplyJob } from "@/app/actions/jobs"

interface JobCardProps {
  job: Job
  onStatusChange?: () => void
}

export function JobCard({ job, onStatusChange }: JobCardProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [saved, setSaved] = useState(job.saved_status)
  const [applied, setApplied] = useState(job.applied_status)
  const [imageError, setImageError] = useState(false)

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsSaving(true)
    const newSavedState = !saved
    try {
      await toggleSaveJob(job.id, newSavedState)
      setSaved(newSavedState)
      toast.success(newSavedState ? "Job saved to your board!" : "Job removed from saved list.")
      if (onStatusChange) onStatusChange()
    } catch (err: any) {
      toast.error(err.message || "Failed to update saved status.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleApply = async () => {
    setIsApplying(true)
    try {
      if (!applied) {
        await toggleApplyJob(job.id, true)
        setApplied(true)
        if (onStatusChange) onStatusChange()
      }
      window.open(job.job_url, "_blank", "noopener,noreferrer")
    } catch (err: any) {
      toast.error(err.message || "Failed to update application status.")
    } finally {
      setIsApplying(false)
    }
  }

  const companyInitials = job.company
    ? job.company.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()
    : "JB"

  const getMatchScoreColor = (score: number) => {
    if (score >= 85) return "text-emerald-500 bg-emerald-500" // Use split classes below for text/bg
    if (score >= 60) return "text-orange-500 bg-orange-500"
    return "text-zinc-500 bg-zinc-500"
  }
  
  const getMatchScoreColorClass = (score: number, type: 'text' | 'bg') => {
    if (score >= 85) return type === 'text' ? "text-[#7ab800]" : "bg-[#7ab800]"
    if (score >= 60) return type === 'text' ? "text-[#F59E0B]" : "bg-[#F59E0B]"
    return type === 'text' ? "text-zinc-500" : "bg-zinc-500"
  }

  const getMatchScoreText = (score: number) => {
    if (score >= 85) return "Excellent match"
    if (score >= 70) return "Fair match"
    if (score >= 60) return "Potential match"
    return "Low match"
  }

  const isRemote = job.location?.toLowerCase().includes("remote") || job.job_type?.toLowerCase().includes("remote")
  const displayLocation = job.location?.replace(/remote/i, "").replace(/^-/, "").trim() || job.location || "San Francisco, CA"

  return (
    <div className="group relative rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:shadow-sm transition-all duration-300 p-5 flex flex-col md:flex-row items-start gap-6">
      
      {/* 1. Logo */}
      <div className="flex-shrink-0">
        {job.company_logo && !imageError ? (
          <img
            src={job.company_logo}
            alt={`${job.company} logo`}
            className="w-16 h-16 rounded-2xl object-contain border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-1.5 shadow-sm"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center font-bold text-lg text-zinc-400 shadow-inner">
            {companyInitials}
          </div>
        )}
      </div>

      {/* 2. Middle Details */}
      <div className="flex-grow flex flex-col min-w-0 h-full">
        {/* Company Name & Platform */}
        <div className="flex items-center gap-3 mb-1">
          <h3 className="text-[17px] font-bold text-zinc-900 dark:text-white truncate">
            {job.company}
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-500 shadow-sm">
            <PencilLine className="size-3 text-zinc-400" />
            {job.platform}
          </span>
        </div>

        {/* Job Title */}
        <p className="text-[15px] font-medium text-zinc-500 dark:text-zinc-400 mb-3 truncate">
          {job.title}
        </p>

        {/* Info Icons */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-zinc-500 dark:text-zinc-400 mb-4">
          <div className="flex items-center gap-1.5">
            <Wifi className="size-4 text-zinc-400" />
            <span className="truncate">{isRemote ? "Remote" : "On-site"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Briefcase className="size-4 text-zinc-400" />
            <span className="truncate">{job.experience_level || "Mid-level"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="size-4 text-zinc-400" />
            <span className="truncate">{displayLocation}</span>
          </div>
        </div>

        {/* Tags */}
        {job.tags && job.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-auto">
            {job.tags.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="text-[12px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-1 rounded-lg"
              >
                {tag}
              </span>
            ))}
            {job.tags.length > 3 && (
              <span className="text-[12px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-1 rounded-lg">
                +{job.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 3. Match Score & Time */}
      <div className="flex-shrink-0 w-full md:w-40 flex flex-col justify-start pt-1 md:pl-2">
        <div className={cn("font-bold text-[14px]", getMatchScoreColorClass(job.match_score, 'text'))}>
          {job.match_score}% Match
        </div>
        <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full mt-2 mb-1.5 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-500", getMatchScoreColorClass(job.match_score, 'bg'))}
            style={{ width: `${job.match_score}%` }}
          />
        </div>
        <div className={cn("text-[12px] font-semibold mb-4", getMatchScoreColorClass(job.match_score, 'text'))}>
          {getMatchScoreText(job.match_score)}
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-zinc-400 font-medium">
          <Clock className="size-3.5" />
          Posted 2 minutes ago
        </div>
      </div>

      {/* 4. Action Buttons */}
      <div className="flex-shrink-0 w-full md:w-[130px] flex flex-col gap-3">
        <Button
          onClick={handleApply}
          className="w-full bg-[#ACF417] hover:bg-[#99db14] text-zinc-900 font-semibold h-9 rounded-lg shadow-sm text-[13px]"
        >
          {applied ? "Applied ✓" : "Apply Now"}
        </Button>
        <Button
          onClick={handleSave}
          variant="outline"
          className="w-full font-semibold h-9 rounded-lg border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-[13px] hover:bg-zinc-50 dark:hover:bg-zinc-900 shadow-sm"
        >
          <Bookmark className={cn("size-3.5 mr-2", saved && "fill-current")} />
          {saved ? "Saved" : "Save"}
        </Button>
      </div>
    </div>
  )
}
